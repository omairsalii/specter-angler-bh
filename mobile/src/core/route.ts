// Sea state along the way out: we sample a few points on the straight line from the start
// to the destination and judge the worst hour of the trip against the craft's limits.
import { isNightAt } from "./astro";
import type { Row } from "./conditions";
import { kmBetween, type LatLng } from "./geo";
import { toNm } from "./nav";
import { verdict, type Craft, type Level } from "./safety";
import { tt } from "../i18n";

/** Typical cruising speed in knots, used only to size the time window we check. */
export const CRUISE_KN: Record<Craft, number> = { shore: 0, kayak: 3, jetski: 25, boat: 18, yacht: 12 };

/** Points along the line, start and end included: one every ~stepKm, at most maxPts. */
export function samplePoints(a: LatLng, b: LatLng, stepKm = 8, maxPts = 6): LatLng[] {
  const km = kmBetween(a, b);
  const n = Math.min(maxPts, Math.max(2, Math.ceil(km / stepKm) + 1));
  return Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1);
    return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
  });
}

/** One-way travel time in hours at the craft's cruising speed. */
export function travelHours(km: number, craft: Craft): number {
  const kn = CRUISE_KN[craft];
  return kn > 0 ? toNm(km) / kn : 0;
}

/** Hours to check: there, a few hours of fishing, and back. Between 3 and 12 hours. */
export function windowHours(km: number, craft: Craft, fishingHours = 3): number {
  return Math.min(12, Math.max(3, Math.ceil(travelHours(km, craft) * 2 + fishingHours)));
}

export type RouteCheck = {
  level: Level;
  wind: number | null;
  gust: number | null;
  wave: number | null;
  /** Index of the sample point with the worst conditions (0 = start). */
  worstAt: number;
  /** First hour (from the start time) at which the worst level is reached. */
  worstTime: Date | null;
  reasons: string[];
  points: number;
};

const rank: Record<Level, number> = { go: 0, caution: 1, nogo: 2 };
const mx = (a: number | null, b: number | null) => (a == null ? b : b == null ? a : Math.max(a, b));

/** series[i] = hourly rows at sample point i (same order as samplePoints). */
export function checkRoute(series: Row[][], pts: LatLng[], from: Date, hours: number, craft: Craft): RouteCheck {
  const end = +from + hours * 3600e3;
  const out: RouteCheck = { level: "go", wind: null, gust: null, wave: null, worstAt: 0, worstTime: null, reasons: [], points: pts.length };
  series.forEach((rows, i) => {
    for (const r of rows) {
      // The hour that contains "from" counts too.
      if (+r.t + 3600e3 <= +from || +r.t > end) continue;
      out.wind = mx(out.wind, r.wind);
      out.gust = mx(out.gust, r.gust);
      out.wave = mx(out.wave, r.wave);
      const v = verdict(r, craft, isNightAt(r.t, pts[i].lat, pts[i].lng));
      if (rank[v.level] > rank[out.level] || (v.level === out.level && out.worstTime && +r.t < +out.worstTime && rank[v.level] > 0)) {
        out.level = v.level;
        out.worstAt = i;
        out.worstTime = r.t;
        out.reasons = v.reasons;
      }
    }
  });
  return out;
}

export function whereText(i: number, n: number): string {
  if (n <= 1 || i === 0) return tt("عند نقطة الانطلاق");
  if (i === n - 1) return tt("عند الوجهة");
  return tt("في منتصف الطريق");
}
