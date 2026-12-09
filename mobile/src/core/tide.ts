// Harmonic tide prediction: Mina Salman gauge (TICON-4, 50 constituents) for the Bahrain coast,
// FES2022 grid for the rest of the Gulf. Screens use tideModelFor(); the Mina-only helpers stay for tests.
import { createTidePredictor } from "@neaps/tide-predictor";
import mina from "../data/mina-salman.json";
import { kmBetween, type LatLng } from "./geo";
import type { FesGrid } from "./fesGrid";
import { tt } from "../i18n";

export type TideExtreme = { type: "high" | "low"; t: Date; h: number };

export type TideStation = LatLng & { id: string; name: string; covers: (p: LatLng) => boolean };

const minaPredictor = createTidePredictor(mina);

export const MINA_SALMAN: TideStation = {
  id: "mina-salman",
  name: tt("ميناء سلمان"),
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

// ---------------------------------------------------------------- Gulf-wide model
// One interface for every place: the Mina Salman gauge where it applies (most accurate for Bahrain),
// otherwise the FES2022 grid (whole Gulf and Gulf of Oman, offline). Per-spot calibration shifts either.

export type TideModel = {
  kind: "gauge" | "model";
  name: string;
  km?: number; // distance to the gauge
  level: (t: Date | number, offMin?: number) => number;
  extremes: (start: Date | number, end: Date | number, offMin?: number) => TideExtreme[];
};

type Predictor = ReturnType<typeof createTidePredictor>;

function wrap(p: Predictor, kind: TideModel["kind"], name: string, km?: number): TideModel {
  return {
    kind, name, km,
    level: (t, off = 0) => p.getWaterLevelAtTime({ time: new Date(+t - off * 6e4) }).level,
    extremes: (a, b, off = 0) => {
      const n = off * 6e4;
      return p
        .getExtremesPrediction({ start: new Date(+a - n), end: new Date(+b - n) })
        .map((s: { high: boolean; time: Date; level: number }) => ({ type: s.high ? "high" : "low", t: new Date(+s.time + n), h: s.level }));
    },
  };
}

const GAUGE_MODEL = wrap(minaPredictor, "gauge", MINA_SALMAN.name);

let fes: FesGrid[] | null = null;
let fesLoading: Promise<FesGrid[] | null> | null = null;
const fesCache = new Map<string, TideModel | null>();

/** Load the FES grids once (bundled with the app). Safe to call many times. */
export function ensureFes(): Promise<FesGrid[] | null> {
  if (fes) return Promise.resolve(fes);
  if (!fesLoading) {
    fesLoading = import("./fesLoad")
      .then((m) => m.loadFes())
      .then((g) => (fes = g))
      .catch(() => {
        fesLoading = null; // retry next time
        return null;
      });
  }
  return fesLoading;
}

export const FES_ATTRIBUTION =
  tt("المد خارج البحرين من نموذج FES2022 الذي أنتجته LEGOS وNOVELTIS وCLS بتمويل من CNES، ويوزعه AVISO+ (aviso.altimetry.fr). عدلناه بقص المناطق الساحلية وتقريب القيم.");

// World packs, by tile: grid, or null when that tile has no coast / could not be fetched.
const world = new Map<string, FesGrid | null>();
const worldLoading = new Map<string, Promise<void>>();

/** Make sure tide constants are on hand for this place: bundled seas first, else its world tile. */
export async function ensureTideFor(p: LatLng): Promise<void> {
  const g = await ensureFes();
  if (MINA_SALMAN.covers(p) || g?.some((x) => x.covers(p.lat, p.lng))) return;
  const { tileKey, parseTile } = await import("./worldTide");
  const key = tileKey(p.lat, p.lng);
  if (world.get(key)) return;
  if (!worldLoading.has(key)) {
    worldLoading.set(
      key,
      import("./worldTideLoad")
        .then((m) => m.loadTile(key))
        .then((b) => {
          world.set(key, b ? parseTile(b) : null);
          fesCache.clear();
        })
        .catch(() => undefined)
        .finally(() => worldLoading.delete(key)),
    );
  }
  await worldLoading.get(key);
}

/** The tide model for a place, or null (inland, outside the covered seas, or FES not loaded yet). */
export function tideModelFor(p: LatLng): TideModel | null {
  if (MINA_SALMAN.covers(p)) return { ...GAUGE_MODEL, km: kmBetween(p, MINA_SALMAN) };
  if (!fes && !world.size) return null;
  const key = `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`;
  if (!fesCache.has(key)) {
    // The Gulf grid first (finest), then the Red Sea and the Arabian Sea.
    let c: ReturnType<FesGrid["constituentsAt"]> = null;
    for (const g of fes ?? []) if ((c = g.constituentsAt(p.lat, p.lng))) break;
    if (!c) for (const g of world.values()) if (g && (c = g.constituentsAt(p.lat, p.lng))) break;
    fesCache.set(key, c ? wrap(createTidePredictor(c), "model", tt("نموذج FES2022")) : null);
  }
  return fesCache.get(key) ?? null;
}
