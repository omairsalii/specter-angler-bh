// A trip in legs: by car to the water's edge, then by sea (or the other way round).
import { kmBetween, type LatLng } from "./geo";
import { bearing, toNm } from "./nav";
import { travelHours } from "./route";
import type { Craft } from "./safety";

export type Pt = LatLng & { name: string; spotId?: string };
export type End = Pt & { land: boolean };
export type LegMode = "car" | "sea";
export type Leg = { mode: LegMode; from: Pt; to: Pt; km: number; nm: number; deg: number };

const leg = (mode: LegMode, from: Pt, to: Pt): Leg => {
  const km = kmBetween(from, to);
  return { mode, from, to, km, nm: toNm(km), deg: bearing(from, to) };
};

/** Same kind of ground at both ends: one leg. Land to sea (or back): two legs through the launch point. */
export function planLegs(start: End, dest: End, launch: Pt | null): Leg[] | null {
  if (start.land === dest.land) return [leg(start.land ? "car" : "sea", start, dest)];
  if (!launch) return null;
  return [leg(start.land ? "car" : "sea", start, launch), leg(dest.land ? "car" : "sea", launch, dest)];
}

export const needsLaunch = (start: End, dest: End) => start.land !== dest.land;

/** Evenly spaced points on the straight line, ends included. */
export function lineSamples(a: LatLng, b: LatLng, n = 40): LatLng[] {
  return Array.from({ length: n }, (_, i) => ({ lat: a.lat + ((b.lat - a.lat) * i) / (n - 1), lng: a.lng + ((b.lng - a.lng) * i) / (n - 1) }));
}

/**
 * Where the line first changes between land and water (null = unknown).
 * Land to sea: the first water point, i.e. the water's edge. Sea to land: the first land point.
 */
export function edgeIndex(water: (boolean | null)[]): number | null {
  const first = water.find((w) => w != null);
  if (first == null) return null;
  for (let i = 1; i < water.length; i++) if (water[i] != null && water[i] !== first) return i;
  return null;
}

/** A sea leg whose straight line passes over land: the angler has to go round (an island, a causeway). */
export function crossesLand(water: (boolean | null)[]): boolean {
  // Ignore the very ends, which sit on the shore.
  const inner = water.slice(2, -2);
  return inner.some((w) => w === false);
}

export const seaMinutes = (l: Leg, craft: Craft) => travelHours(l.km, craft) * 60;

export const LEG_ICON: Record<LegMode, string> = { car: "🚗", sea: "🌊" };
