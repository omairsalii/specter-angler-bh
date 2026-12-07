// Point-to-point guidance: distance and compass bearing from the angler to a spot.
// For orientation only, not a certified marine navigation aid.
import { kmBetween, type LatLng } from "./geo";

/** Initial great-circle bearing in degrees (0 = north, clockwise). */
export function bearing(a: LatLng, b: LatLng): number {
  const d = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * d) * Math.cos(b.lat * d);
  const x = Math.cos(a.lat * d) * Math.sin(b.lat * d) - Math.sin(a.lat * d) * Math.cos(b.lat * d) * Math.cos((b.lng - a.lng) * d);
  return (Math.atan2(y, x) / d + 360) % 360;
}

const POINTS = ["شمال", "شمال شرق", "شرق", "جنوب شرق", "جنوب", "جنوب غرب", "غرب", "شمال غرب"];
export const cardinal = (deg: number) => POINTS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

export function fmtDistance(km: number): string {
  if (km < 1) return `${Math.round((km * 1000) / 10) * 10} م`;
  if (km < 10) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}

/** Nautical miles, which boat users read on their charts. */
export const toNm = (km: number) => km / 1.852;

export const ARRIVED_KM = 0.05;

export function guidance(me: LatLng, to: LatLng) {
  const km = kmBetween(me, to), deg = bearing(me, to);
  return { km, deg, nm: toNm(km), arrived: km <= ARRIVED_KM, text: `${fmtDistance(km)} باتجاه ${cardinal(deg)} (${Math.round(deg)}°)` };
}

/** Land route in the phone's maps app (to reach a shore spot by car). */
export const drivingUrl = (to: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}&travelmode=driving`;
