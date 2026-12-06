// Harmonic tide prediction. Today: Mina Salman (TICON-4, 50 constituents) for the Bahrain coast.
// Later: FES2022 grid for the whole Gulf, behind the same interface.
import { createTidePredictor } from "@neaps/tide-predictor";
import mina from "../data/mina-salman.json";
import { kmBetween, type LatLng } from "./geo";

export type TideExtreme = { type: "high" | "low"; t: Date; h: number };

export type TideStation = LatLng & { id: string; name: string; covers: (p: LatLng) => boolean };

const minaPredictor = createTidePredictor(mina);

export const MINA_SALMAN: TideStation = {
  id: "mina-salman",
  name: "ميناء سلمان",
  lat: 26.233,
  lng: 50.6,
  covers: ({ lat, lng }) => lat >= 25.5 && lat <= 26.75 && lng >= 50.15 && lng <= 50.95,
};

/** The station that serves a point, or null if we have no harmonics for it yet. */
export function stationFor(p: LatLng): TideStation | null {
  return MINA_SALMAN.covers(p) ? MINA_SALMAN : null;
}

/** Water level (m above MSL) at time t. offMin = per-spot calibration offset in minutes (+ = later than the station). */
export function tideLevel(t: Date | number, offMin = 0): number {
  return minaPredictor.getWaterLevelAtTime({ time: new Date(+t - offMin * 6e4) }).level;
}

export function tideExtremes(start: Date | number, end: Date | number, offMin = 0): TideExtreme[] {
  const n = offMin * 6e4;
  return minaPredictor
    .getExtremesPrediction({ start: new Date(+start - n), end: new Date(+end - n) })
    .map((s: { high: boolean; time: Date; level: number }) => ({
      type: s.high ? "high" : "low",
      t: new Date(+s.time + n),
      h: s.level,
    }));
}

/** Tide coefficient 20–120: today's range scaled against the year's smallest and largest daily range. */
export function tideCoefficient(dayStart: number, yearRange: { min: number; max: number }): number {
  const ex = tideExtremes(dayStart, dayStart + 864e5);
  if (ex.length < 2) return 0;
  const hs = ex.map((e) => e.h);
  const range = Math.max(...hs) - Math.min(...hs);
  const k = (range - yearRange.min) / Math.max(0.01, yearRange.max - yearRange.min);
  return Math.round(20 + 100 * Math.max(0, Math.min(1, k)));
}

export const distanceToStation = (p: LatLng, s: TideStation = MINA_SALMAN) => kmBetween(p, s);
