// Sun and moon, after the SunCalc formulas (ported from the web app)
import { tt } from "../i18n";
const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, OBL = rad * 23.4397;
const toDays = (d: Date) => d.valueOf() / dayMs - 0.5 + J1970 - J2000;
const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * dayMs);

export function sunTimes(date: Date, lat: number, lng: number) {
  const lw = rad * -lng, phi = rad * lat, d = toDays(date);
  const n = Math.round(d - 0.0009 - lw / (2 * Math.PI));
  const ds = 0.0009 + lw / (2 * Math.PI) + n;
  const M = rad * (357.5291 + 0.98560028 * ds);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(OBL) * Math.sin(L));
  const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  const a = 0.0009 + (w + lw) / (2 * Math.PI) + n;
  const Jset = J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const Jrise = Jnoon - (Jset - Jnoon);
  return { sunrise: fromJulian(Jrise), sunset: fromJulian(Jset) };
}

/** 0 = new moon, 0.5 = full moon */
export function moonPhase(date: Date): number {
  const jd = date.valueOf() / dayMs + 2440587.5;
  let p = ((jd - 2451550.1) / 29.530588853) % 1;
  if (p < 0) p += 1;
  return p;
}

export function moonName(p: number): string {
  if (p < 0.04 || p > 0.96) return tt("محاق");
  if (p < 0.21) return tt("هلال متزايد");
  if (p < 0.29) return tt("تربيع أول");
  if (p < 0.46) return tt("أحدب متزايد");
  if (p < 0.54) return tt("بدر");
  if (p < 0.71) return tt("أحدب متناقص");
  if (p < 0.79) return tt("تربيع أخير");
  return tt("هلال متناقص");
}

/** True before sunrise or after sunset on that day at that place. */
export function isNightAt(t: Date, lat: number, lng: number): boolean {
  const n = new Date(t);
  n.setHours(12, 0, 0, 0);
  const s = sunTimes(n, lat, lng);
  return t < s.sunrise || t > s.sunset;
}
