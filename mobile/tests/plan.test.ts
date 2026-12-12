import { describe, expect, it } from "vitest";
import { crossesLand, edgeIndex, lineSamples, needsLaunch, planLegs } from "../src/core/plan";
import { crossTrack, fmtDM, xteText, fmtDuration, etaMinutes } from "../src/core/nav";
import { COUNTRIES, countryById } from "../src/core/countries";

const A = { lat: 26.0, lng: 50.5, name: "البيت" }, L = { lat: 26.0, lng: 50.6, name: "المرفأ" }, B = { lat: 26.1, lng: 50.8, name: "فشت" };

describe("trip legs", () => {
  it("land to sea goes by car to the launch point, then by sea", () => {
    const legs = planLegs({ ...A, land: true }, { ...B, land: false }, L)!;
    expect(legs.map((l) => l.mode)).toEqual(["car", "sea"]);
    expect(legs[0].to).toBe(L);
    expect(legs[1].from).toBe(L);
    expect(legs[1].nm).toBeGreaterThan(10);
  });
  it("needs a launch point only when the ground changes", () => {
    expect(planLegs({ ...A, land: true }, { ...B, land: false }, null)).toBeNull();
    expect(needsLaunch({ ...A, land: false }, { ...B, land: false })).toBe(false);
    expect(planLegs({ ...A, land: false }, { ...B, land: false }, null)!.map((l) => l.mode)).toEqual(["sea"]);
    expect(planLegs({ ...B, land: false }, { ...A, land: true }, L)!.map((l) => l.mode)).toEqual(["sea", "car"]);
  });
  it("finds the water's edge and land in the way", () => {
    expect(edgeIndex([false, false, true, true])).toBe(2);
    expect(edgeIndex([true, null, false])).toBe(2);
    expect(edgeIndex([null, null])).toBeNull();
    expect(crossesLand([true, true, true, false, true, true, true])).toBe(true);
    expect(crossesLand([false, true, true, true, true, true, false])).toBe(false);
    expect(lineSamples(A, B, 5)).toHaveLength(5);
  });
});

describe("navigation helpers", () => {
  it("cross-track: right is positive", () => {
    const a = { lat: 26, lng: 50 }, b = { lat: 27, lng: 50 }; // due north
    expect(crossTrack(a, b, { lat: 26.5, lng: 50.01 })).toBeGreaterThan(0.9); // east = right
    expect(crossTrack(a, b, { lat: 26.5, lng: 49.99 })).toBeLessThan(-0.9);
    expect(xteText(0.01)).toBe("على المسار");
    expect(xteText(-0.25)).toContain("يسار");
  });
  it("marine radio coordinates", () => {
    expect(fmtDM({ lat: 26.1, lng: 50.55 })).toBe("26°06.000'N 050°33.000'E");
  });
  it("durations", () => {
    expect(fmtDuration(45)).toBe("45 دقيقة");
    expect(fmtDuration(90)).toBe("1 س 30 د");
    expect(etaMinutes(18.52, 20)).toBeCloseTo(30, 5);
  });
  it("countries", () => {
    expect(COUNTRIES.slice(0, 6).map((c) => c.id)).toEqual(["bh", "kw", "sa", "qa", "ae", "om"]);
    expect(new Set(COUNTRIES.map((c) => c.id)).size).toBe(COUNTRIES.length);
    expect(COUNTRIES.length).toBeGreaterThan(80);
    expect(countryById("zz").id).toBe("bh");
  });
});

describe("country safety info", () => {
  it("every country has a sea emergency number and a fisheries authority", () => {
    for (const c of COUNTRIES) {
      expect(c.sea.length).toBeGreaterThan(0);
      expect(c.sea.every((e) => /^\d{2,8}$/.test(e.number))).toBe(true);
      expect(c.fisheries.length).toBeGreaterThan(5);
      expect(Math.abs(c.lat) <= 70 && Math.abs(c.lng) <= 180).toBe(true);
      if (c.region !== "الخليج") expect(c.sea.some((e) => e.number === "112")).toBe(true);
    }
    expect(countryById("bh").sea[0].number).toBe("994");
    expect(countryById("ae").sea[0].number).toBe("996");
  });
});

describe("tides beyond the Gulf", () => {
  it("Jeddah and Salalah get a tide model", async () => {
    const { ensureFes, tideModelFor } = await import("../src/core/tide");
    await ensureFes();
    for (const p of [{ lat: 21.5, lng: 39.1 }, { lat: 16.95, lng: 54.0 }, { lat: 20.6, lng: 58.9 }]) {
      const m = tideModelFor(p);
      expect(m, JSON.stringify(p)).not.toBeNull();
      const lv = m!.level(new Date("2026-12-08T06:00:00Z"), 0);
      expect(Math.abs(lv)).toBeLessThan(3);
    }
  });
});

describe("guide and gear", () => {
  it("carries the field guide over", async () => {
    const { GUIDE, runs } = await import("../src/core/guide");
    expect(GUIDE.fish.length).toBe(43);
    // Every fish belongs to at least one sea, and every sea has fish, with some dangerous ones.
    const { SEAS } = await import("../src/core/seas");
    expect(GUIDE.fish.every((f) => f.seas.length > 0 && f.seas.every((s) => (SEAS as readonly string[]).includes(s)))).toBe(true);
    for (const s of SEAS) expect(GUIDE.fish.filter((f) => f.seas.includes(s) && f.tags.includes("danger")).length).toBeGreaterThan(0);
    expect(GUIDE.fish.every((f) => f.svg.startsWith("<svg") && !f.tags.includes("ban"))).toBe(true);
    expect(JSON.stringify(GUIDE)).not.toMatch(/البحرين|ممنوع صيده/);
    expect(GUIDE.lures.length).toBe(10);
    expect(runs("<b>الطول:</b> 2.4 م")).toEqual([{ t: "الطول:", b: true }, { t: " 2.4 م", b: false }]);
  });
  it("warns when the lure is too heavy for the rod", async () => {
    const { gearWarning } = await import("../src/core/gear");
    expect(gearWarning("20–40 غ", { min: 10, max: 30 })).toContain("30");
    expect(gearWarning("10–20 غ", { min: 10, max: 30 })).toBeNull();
    expect(gearWarning("10–20 غ", null)).toBeNull();
  });
});

describe("tide extras", () => {
  it("coefficient and calibration", async () => {
    const { ensureFes, tideModelFor } = await import("../src/core/tide");
    const { coefficient, calibrationOffset } = await import("../src/core/tideExtra");
    await ensureFes();
    const m = tideModelFor({ lat: 26.2, lng: 50.62 })!;
    const d = new Date(2026, 11, 8).getTime();
    const c = coefficient(m, d);
    expect(c).toBeGreaterThanOrEqual(20);
    expect(c).toBeLessThanOrEqual(120);
    const hi = m.extremes(d, d + 864e5, 0).find((e) => e.type === "high")!;
    expect(calibrationOffset(m, "high", +hi.t + 20 * 6e4)).toBe(20);
  });
});

describe("backup", () => {
  it("round-trips spots through JSON and GPX", async () => {
    const { spotsJson, spotsGpx, parseBackup } = await import("../src/core/backup");
    const s = [{ id: "a", name: "فشت <العظم>", kind: "user" as const, lat: 26.1, lng: 50.6, createdAt: 1, updatedAt: 1 }];
    expect(parseBackup(spotsJson(s))[0]).toMatchObject({ name: "فشت <العظم>", lat: 26.1 });
    const g = spotsGpx(s);
    expect(g).toContain("&lt;العظم&gt;");
    expect(parseBackup(g)[0]).toMatchObject({ lat: 26.1, lng: 50.6 });
    expect(parseBackup('{"spots":[{"name":"x","lat":999,"lng":1}]}')).toHaveLength(0);
  });
});
