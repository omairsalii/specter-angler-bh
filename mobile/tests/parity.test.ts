/// <reference types="node" />
// The new core must give the same numbers as the web app that anglers already use.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { tideLevel, tideExtremes } from "../src/core/tide";
import { solunarPeriods } from "../src/core/solunar";
import { factorsAt, bestWindow, scoreAll } from "../src/core/score";
import type { Row } from "../src/core/conditions";

const web = path.resolve(__dirname, "../..");
const ctx: Record<string, unknown> = { window: {} as Record<string, unknown> };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(web, "tide.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(web, "solunar.js"), "utf8"), ctx);
const W = ctx.window as {
  HTIDE: { level: (t: Date, o: number) => number; extremes: (a: number, b: number, o: number) => { type: string; t: Date; h: number }[] };
  Solunar: { periods: (d: number, la: number, ln: number) => { type: string; center: Date }[] };
};

describe("tide parity with the web app", () => {
  it("water level matches at many times and offsets", () => {
    const t0 = Date.parse("2026-12-01T00:00:00+03:00");
    for (let k = 0; k < 200; k++) {
      const t = new Date(t0 + k * 3.7 * 36e5);
      const off = (k % 5) * 7 - 14;
      expect(tideLevel(t, off)).toBeCloseTo(W.HTIDE.level(t, off), 9);
    }
  });
  it("extremes match", () => {
    const a = Date.parse("2026-12-06T00:00:00+03:00"), b = a + 7 * 864e5;
    const mine = tideExtremes(a, b, 12), theirs = W.HTIDE.extremes(a, b, 12);
    expect(mine.length).toBe(theirs.length);
    mine.forEach((e, i) => {
      expect(e.type).toBe(theirs[i].type);
      expect(+e.t).toBe(+theirs[i].t);
      expect(e.h).toBeCloseTo(theirs[i].h, 9);
    });
  });
});

describe("solunar parity with the web app", () => {
  it("same periods for a month of days", () => {
    const d0 = new Date(2026, 11, 1).getTime();
    for (let k = 0; k < 30; k++) {
      const d = d0 + k * 864e5;
      const mine = solunarPeriods(d, 26.2, 50.6), theirs = W.Solunar.periods(d, 26.2, 50.6);
      expect(mine.map((p) => [p.type, +p.center])).toEqual(theirs.map((p) => [p.type, +p.center]));
    }
  });
});

describe("score", () => {
  const base = Date.parse("2026-12-07T00:00:00+03:00");
  const rows: Row[] = Array.from({ length: 48 }, (_, i) => {
    const t = new Date(base + i * 36e5);
    return { t, air: 24, p: 1015 - i * 0.2, cloud: 20, wind: 12, wdir: 330, gust: 18, wave: 0.4, sst: 24, sl: tideLevel(t), cur: 0.1 };
  });
  it("stays within 0–100 and explains itself", () => {
    for (const s of scoreAll(rows, 26.1, 50.55)) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
    }
    expect(factorsAt(rows, 10, 26.1, 50.55).why.length).toBeGreaterThan(0);
  });
  it("finds a best window for the day", () => {
    const bw = bestWindow(scoreAll(rows, 26.1, 50.55), new Date(base + 3 * 36e5));
    expect(bw).not.toBeNull();
  });
});

describe("conditions payload", () => {
  it("maps proxy payload to rows, matching marine hours by timestamp", async () => {
    const { toRows } = await import("../src/core/conditions");
    const time = ["2026-12-07T05:00", "2026-12-07T06:00", "2026-12-07T07:00"];
    const rows = toRows({
      utc_offset_seconds: 10800,
      hourly: { time, temperature_2m: [20, 21, 22], pressure_msl: [1015, 1014, 1013], cloud_cover: [0, 10, 20], wind_speed_10m: [5, 6, 7], wind_direction_10m: [0, 0, 0], wind_gusts_10m: [9, 9, 9] },
      marine: { wave_height: { time: time.slice(1), values: [0.4, 0.5], km: 3.2 } },
    });
    expect(rows).toHaveLength(3);
    expect(rows[0].t.toISOString()).toBe("2026-12-07T02:00:00.000Z");
    expect(rows[0].wave).toBeNull();
    expect(rows[1].wave).toBe(0.4);
    expect(rows[2].sst).toBeNull();
  });
});

describe("navigation", () => {
  it("bearing and distance", async () => {
    const { bearing, cardinal, guidance, fmtDistance } = await import("../src/core/nav");
    expect(Math.round(bearing({ lat: 26, lng: 50 }, { lat: 27, lng: 50 }))).toBe(0);
    expect(Math.round(bearing({ lat: 26, lng: 50 }, { lat: 26, lng: 51 }))).toBe(90);
    expect(cardinal(181)).toBe("جنوب");
    expect(cardinal(350)).toBe("شمال");
    expect(fmtDistance(0.234)).toBe("230 م");
    expect(fmtDistance(3.27)).toBe("3.3 كم");
    const g = guidance({ lat: 26.1, lng: 50.55 }, { lat: 26.1003, lng: 50.5501 });
    expect(g.arrived).toBe(true);
  });
});

describe("rig advisor parity with the web app", () => {
  it("same advice for every combination", async () => {
    const { recommend } = await import("../src/core/rig");
    const html = fs.readFileSync(path.join(web, "index.html"), "utf8");
    const src = html.slice(html.indexOf("function recommend(c){"), html.indexOf("function rigHtml("));
    const webRecommend = vm.runInNewContext(`(${src.replace("function recommend", "function")})`) as (c: object) => Record<string, unknown>;
    const strip = (v: unknown): unknown =>
      typeof v === "string" ? v.replace(/[ً-ْ]/g, "") : Array.isArray(v) ? v.map(strip) : v;
    let n = 0;
    for (const clarity of ["clear", "stained", "murky"] as const)
      for (const light of ["low", "day", "cloudy", "night"] as const)
        for (const bottom of ["sand", "rocks", "grass"] as const)
          for (const depth of ["shallow", "mid", "deep"] as const)
            for (const [wind, wave, sst] of [[8, 0.3, 25], [18, 0.6, 19], [24, 1.2, 31], [30, 1.6, 27]]) {
              const c = { clarity, light, bottom, depth, wind, wave, sst };
              const a = recommend(c), b = webRecommend(c);
              for (const k of ["lure", "alt", "color", "weight", "retrieve", "main", "leader", "why", "knots", "keys"] as const)
                expect(a[k] ?? "").toEqual(strip(b[k]) ?? "");
              n++;
            }
    expect(n).toBe(432);
  });
});

describe("FES grid interpolation", () => {
  it("interpolates constants and handles the 0/360 phase wrap", async () => {
    const { FesGrid } = await import("../src/core/fesGrid");
    // 2×2 grid, all sea; one constituent; phases 350° and 10° must average near 0°, not 180°.
    const idx = { grid: { lat0: 26, lon0: 50, dlat: 0.1, dlon: 0.1, nlat: 2, nlon: 2 }, constituents: ["M2"], sea_runs: [[0, 4]] as [number, number][] };
    const rec = (amp: number, ph: number) => [amp, Math.round(ph * 50)];
    const data = new Int16Array([...rec(500, 350), ...rec(500, 10), ...rec(500, 350), ...rec(500, 10)]);
    const g = new FesGrid(idx, data);
    const c = g.constituentsAt(26.05, 50.05)![0];
    expect(c.name).toBe("M2");
    expect(c.amplitude).toBeGreaterThan(0.49);
    expect(Math.min(c.phase, 360 - c.phase)).toBeLessThan(0.5);
    expect(g.constituentsAt(30, 55)).toBeNull();
  });
});

describe("Gulf-wide tide model", () => {
  it("gauge in Bahrain, FES elsewhere in the Gulf, nothing inland", async () => {
    const { ensureFes, tideModelFor } = await import("../src/core/tide");
    await ensureFes();
    expect(tideModelFor({ lat: 26.2, lng: 50.6 })?.kind).toBe("gauge");
    const dubai = tideModelFor({ lat: 25.27, lng: 55.28 });
    expect(dubai?.kind).toBe("model");
    const a = Date.parse("2026-12-07T00:00:00+04:00");
    const ex = dubai!.extremes(a, a + 864e5);
    expect(ex.length).toBeGreaterThanOrEqual(3);
    expect(ex.length).toBeLessThanOrEqual(5);
    const range = Math.max(...ex.map((e) => e.h)) - Math.min(...ex.map((e) => e.h));
    expect(range).toBeGreaterThan(0.3);
    expect(range).toBeLessThan(3);
    expect(tideModelFor({ lat: 24.7, lng: 46.7 })).toBeNull(); // Riyadh
  });
});

describe("craft safety", () => {
  it("grades by craft and finds when it worsens", async () => {
    const { verdict, safeUntil } = await import("../src/core/safety");
    const row = (wind: number, wave: number, h = 0) => ({ t: new Date(Date.UTC(2026, 11, 7, h)), air: 22, p: 1015, cloud: 0, wind, wdir: 0, gust: wind * 1.3, wave, sst: 24, sl: 0, cur: 0 });
    const calm = row(10, 0.2);
    expect(verdict(calm, "kayak").level).toBe("go");
    expect(verdict(row(16, 0.2), "kayak").level).toBe("caution");
    expect(verdict(row(16, 0.2), "boat").level).toBe("go");
    expect(verdict(row(30, 1.0), "jetski").level).toBe("nogo");
    expect(verdict(row(30, 1.0), "yacht").level).toBe("go");
    expect(verdict(row(40, 1.6), "yacht").level).toBe("caution");
    expect(verdict(row(65, 1.0), "yacht").level).toBe("nogo");
    expect(verdict(calm, "kayak", true).level).toBe("caution");
    const rows = [row(8, 0.2, 0), row(9, 0.2, 1), row(16, 0.3, 2), row(22, 0.6, 3)];
    expect(safeUntil(rows, 0, "kayak", () => false)?.getUTCHours()).toBe(2);
    expect(safeUntil(rows, 0, "boat", () => false)).toBeNull();
  });
});
