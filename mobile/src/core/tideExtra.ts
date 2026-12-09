// Extra tide tools from the first app, now for any place the model covers.
import type { TideExtreme } from "./tide";
import { tt } from "../i18n";

type Model = { extremes: (a: number, b: number, off: number) => TideExtreme[] };
const DAY = 864e5;

/** Daily tidal range (m) for the day starting at dayStart. */
export function dayRange(m: Model, dayStart: number): number {
  const ex = m.extremes(dayStart, dayStart + DAY, 0);
  if (ex.length < 2) return 0;
  const hs = ex.map((e) => e.h);
  return Math.max(...hs) - Math.min(...hs);
}

const yearCache = new WeakMap<object, { min: number; max: number }>();
/** Smallest and largest daily range over about a year, sampled every 3 days. */
export function yearRange(m: Model, from = Date.now()): { min: number; max: number } {
  const c = yearCache.get(m);
  if (c) return c;
  let min = Infinity, max = 0;
  const d0 = new Date(from);
  d0.setHours(0, 0, 0, 0);
  for (let i = -180; i <= 180; i += 3) {
    const r = dayRange(m, +d0 + i * DAY);
    if (r > 0) [min, max] = [Math.min(min, r), Math.max(max, r)];
  }
  const out = { min: isFinite(min) ? min : 0, max };
  yearCache.set(m, out);
  return out;
}

/** Tide coefficient 20 to 120: today's range against the year's smallest and largest. */
export function coefficient(m: Model, dayStart: number): number {
  const yr = yearRange(m, dayStart);
  const k = (dayRange(m, dayStart) - yr.min) / Math.max(0.01, yr.max - yr.min);
  return Math.round(20 + 100 * Math.max(0, Math.min(1, k)));
}

export const coefLabel = (c: number) => (c >= 90 ? tt("مد كبير") : c >= 60 ? tt("مد متوسط") : tt("مد صغير"));

/** Calibration from the angler's own eyes: minutes between what he saw and the nearest predicted extreme. */
export function calibrationOffset(m: Model, kind: "high" | "low", now = Date.now()): number | null {
  const ex = m.extremes(now - 6 * 36e5, now + 6 * 36e5, 0).filter((e) => e.type === kind);
  if (!ex.length) return null;
  const near = ex.reduce((a, b) => (Math.abs(+b.t - now) < Math.abs(+a.t - now) ? b : a));
  const off = Math.round((now - +near.t) / 6e4);
  return Math.abs(off) > 240 ? null : off;
}
