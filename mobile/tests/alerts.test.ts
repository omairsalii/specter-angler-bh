import { describe, expect, it } from "vitest";
import { alertTime, excellentWindows, pickAlerts } from "../src/core/alerts";
import type { Scored } from "../src/core/score";

const base = new Date(2026, 11, 10, 0, 0, 0).getTime();
const hour = (h: number, score: number, wind = 10): Scored =>
  ({ score, lightK: "day", tideState: "مد صاعد (ساعتان)", row: { t: new Date(base + h * 36e5), wind, gust: wind, wave: 0.3 } }) as unknown as Scored;

describe("excellent windows", () => {
  const scored = [hour(5, 60), hour(6, 75), hour(7, 82), hour(8, 71), hour(9, 40), hour(30, 90), hour(31, 90, 60)];
  it("joins consecutive good hours and keeps the peak", () => {
    const ws = excellentWindows(scored, "boat", 70, base);
    expect(ws).toHaveLength(2);
    expect(ws[0].start.getHours()).toBe(6);
    expect(ws[0].end.getHours()).toBe(9);
    expect(ws[0].peak).toBe(82);
  });
  it("drops hours the sea does not allow for the craft", () => {
    const ws = excellentWindows(scored, "boat", 70, base);
    expect(+ws[1].end - +ws[1].start).toBe(36e5);
  });
  it("moves a night alert to 21:00 the evening before", () => {
    const at = alertTime({ start: new Date(base + 6 * 36e5), end: new Date(base + 9 * 36e5), peak: 80, tide: "" }, 2, base - 12 * 36e5)!;
    expect(at.getHours()).toBe(21);
    expect(at.getDate()).toBe(9);
  });
  it("one alert per day, none in the past", () => {
    const ws = excellentWindows(scored, "shore", 70, base);
    expect(pickAlerts(ws, 1, 6, base + 5.5 * 36e5)).toHaveLength(1);
  });
});

import { tripReport } from "../src/core/report";
describe("trip report", () => {
  it("adds up time, distance, reach and catches", () => {
    const t0 = Date.UTC(2026, 11, 10, 5);
    const r = tripReport(
      { name: "فشت", startedAt: t0, endedAt: t0 + 2 * 36e5, maxKn: 18.4, points: [{ lat: 26, lng: 50.5 }, { lat: 26.1, lng: 50.5 }, { lat: 26, lng: 50.5 }] },
      [{ at: t0 + 36e5, fish: "hamour", count: 2, lure: "جك" }, { at: t0 - 5 * 36e5, fish: "safi", count: 1, lure: "جك" }],
    );
    expect(r.mins).toBe(120);
    expect(r.km).toBeGreaterThan(22);
    expect(r.farKm).toBeGreaterThan(11);
    expect(r.caught).toBe(2);
    expect(r.avgKn).toBeGreaterThan(5);
    expect(r.maxKn).toBe(18.4);
  });
});
