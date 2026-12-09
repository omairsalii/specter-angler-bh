// Point-to-point guidance: distance and compass bearing from the angler to a spot.
// For orientation only, not a certified marine navigation aid.
import { kmBetween, type LatLng } from "./geo";
import { tt } from "../i18n";

/** Initial great-circle bearing in degrees (0 = north, clockwise). */
export function bearing(a: LatLng, b: LatLng): number {
  const d = Math.PI / 180;
  const y = Math.sin((b.lng - a.lng) * d) * Math.cos(b.lat * d);
  const x = Math.cos(a.lat * d) * Math.sin(b.lat * d) - Math.sin(a.lat * d) * Math.cos(b.lat * d) * Math.cos((b.lng - a.lng) * d);
  return (Math.atan2(y, x) / d + 360) % 360;
}

const POINTS = [tt("شمال"), tt("شمال شرق"), tt("شرق"), tt("جنوب شرق"), tt("جنوب"), tt("جنوب غرب"), tt("غرب"), tt("شمال غرب")];
export const cardinal = (deg: number) => POINTS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

export function fmtDistance(km: number): string {
  if (km < 1) return tt("{0} م", Math.round((km * 1000) / 10) * 10);
  if (km < 10) return tt("{0} كم", km.toFixed(1));
  return tt("{0} كم", Math.round(km));
}

/** Nautical miles, which boat users read on their charts. */
export const toNm = (km: number) => km / 1.852;

export const ARRIVED_KM = 0.05;

export function guidance(me: LatLng, to: LatLng) {
  const km = kmBetween(me, to), deg = bearing(me, to);
  return { km, deg, nm: toNm(km), arrived: km <= ARRIVED_KM, text: tt("{0} باتجاه {1} ({2}°)", fmtDistance(km), cardinal(deg), Math.round(deg)) };
}

/** Land route in the phone's maps app (to reach a shore spot by car). */
export const drivingUrl = (to: LatLng, from?: LatLng) =>
  `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from.lat},${from.lng}` : ""}&destination=${to.lat},${to.lng}&travelmode=driving`;

/**
 * Cross-track distance in km: how far the angler is off the planned line from `a` to `b`.
 * Positive = right of the track (looking towards b), negative = left.
 */
export function crossTrack(a: LatLng, b: LatLng, p: LatLng): number {
  const R = 6371, d = Math.PI / 180;
  const d13 = kmBetween(a, p) / R;
  const t13 = bearing(a, p) * d, t12 = bearing(a, b) * d;
  return Math.asin(Math.sin(d13) * Math.sin(t13 - t12)) * R;
}

export function xteText(km: number): string {
  const m = Math.abs(km) * 1000;
  if (m < 30) return tt("على المسار");
  return tt("انحرفت {0} {1} المسار", fmtDistance(Math.abs(km)), km > 0 ? tt("يمين") : tt("يسار"));
}

/** Minutes to go at a given speed in knots. */
export const etaMinutes = (km: number, kn: number) => (kn > 0 ? (toNm(km) / kn) * 60 : null);

export function fmtDuration(min: number): string {
  if (min < 1) return tt("أقل من دقيقة");
  if (min < 60) return tt("{0} دقيقة", Math.round(min));
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return m ? tt("{0} س {1} د", h, m) : tt("{0} س", h);
}

/** Degrees and decimal minutes, the format read out on marine radio: 26°06.000'N 050°33.000'E */
export function fmtDM(p: LatLng): string {
  const part = (v: number, pos: string, neg: string, w: number) => {
    const a = Math.abs(v), deg = Math.floor(a), min = (a - deg) * 60;
    return `${String(deg).padStart(w, "0")}°${min.toFixed(3).padStart(6, "0")}'${v >= 0 ? pos : neg}`;
  };
  return `${part(p.lat, "N", "S", 2)} ${part(p.lng, "E", "W", 3)}`;
}
