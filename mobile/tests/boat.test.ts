import { describe, expect, it } from "vitest";
import { samplePoints, windowHours, checkRoute, travelHours } from "../src/core/route";
import { boatTips, fuelRange } from "../src/core/boat";
import { tripMessage } from "../src/core/trip";
import type { Row } from "../src/core/conditions";

const row = (t: Date, wind: number, wave: number): Row => ({
  t, air: 25, p: 1010, cloud: 0, wind, wdir: 0, gust: wind * 1.3, wave, sst: 25, sl: 0, cur: 0,
});

describe("route conditions", () => {
  const a = { lat: 26.2, lng: 50.6 }, b = { lat: 26.5, lng: 50.9 };
  it("samples start, end and points in between", () => {
    const p = samplePoints(a, b);
    expect(p[0]).toEqual(a);
    expect(p[p.length - 1]).toEqual(b);
    expect(p.length).toBeGreaterThanOrEqual(3);
    expect(p.length).toBeLessThanOrEqual(6);
    expect(samplePoints(a, a).length).toBe(2);
  });
  it("sizes the window from the trip length", () => {
    expect(travelHours(18.52, "boat")).toBeCloseTo(10 / 18, 3);
    expect(windowHours(5, "boat")).toBe(4);
    expect(windowHours(30, "kayak")).toBe(12);
    expect(windowHours(1, "jetski")).toBe(4);
  });
  it("takes the worst hour at the worst point", () => {
    const now = new Date("2026-12-07T08:30:00Z");
    const hrs = (w: number[], wv: number[]) => w.map((x, i) => row(new Date(Date.parse("2026-12-07T08:00:00Z") + i * 3600e3), x, wv[i]));
    const pts = [a, { lat: 26.35, lng: 50.75 }, b];
    const series = [hrs([10, 10, 10, 10, 10], [0.3, 0.3, 0.3, 0.3, 0.3]), hrs([10, 30, 10, 10, 50], [0.3, 1.0, 0.3, 0.3, 2]), hrs([10, 10, 10, 10, 10], [0.3, 0.3, 0.3, 0.3, 0.3])];
    const c = checkRoute(series, pts, now, 3, "boat");
    expect(c.level).toBe("caution"); // the 50 km/h hour is outside the 3-hour window
    expect(c.worstAt).toBe(1);
    expect(c.wind).toBe(30);
    expect(checkRoute(series, pts, now, 5, "boat").level).toBe("nogo");
  });
});

describe("boat advice", () => {
  it("has no boat tips from the shore", () => expect(boatTips("shore", 10, 10)).toEqual([]));
  it("scales the jig with depth and drift", () => {
    const calm = boatTips("boat", 30, 5).find((t) => t.title === "الجك العمودي")!.lines[0];
    const windy = boatTips("boat", 30, 25).find((t) => t.title === "الجك العمودي")!.lines[0];
    expect(calm).toContain("50 إلى 80 غ");
    expect(windy).toContain("ثقلناه");
    expect(boatTips("kayak", 5, 5)[0].title).toContain("الكاياك");
  });
  it("fuel range follows the rule of thirds", () => {
    const r = fuelRange(60, 20, 25)!;
    expect(r.hours).toBe(3);
    expect(r.totalNm).toBe(75);
    expect(r.outNm).toBe(25);
    expect(fuelRange(0, 20, 25)).toBeNull();
  });
});

describe("trip plan", () => {
  it("builds the message with a map link and return time", () => {
    const now = new Date(2026, 11, 7, 6, 0);
    const m = tripMessage({ to: { lat: 26.3, lng: 50.7, name: "فشت" }, craft: "jetski", people: 2, back: new Date(2026, 11, 7, 11, 30) }, now);
    expect(m).toContain("الوجهة: فشت");
    expect(m).toContain("maps.google.com/?q=26.30000,50.70000");
    expect(m).toContain("جتسكي");
    expect(m).toContain("اليوم الساعة 11:30");
  });
});
