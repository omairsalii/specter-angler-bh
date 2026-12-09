// The way the angler actually went, so he can come back the same way (around the reefs he passed).
import { kmBetween, type LatLng } from "./geo";
import { bearing, toNm } from "./nav";
import type { Leg, Pt } from "./plan";
import { tt } from "../i18n";

/** Add a fix only when it moved far enough, so the track stays small. */
export function addFix(track: LatLng[], p: LatLng, minMeters = 15): LatLng[] {
  const last = track[track.length - 1];
  if (last && kmBetween(last, p) * 1000 < minMeters) return track;
  return [...track, { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }];
}

export const trackKm = (t: LatLng[]) => t.slice(1).reduce((s, p, i) => s + kmBetween(t[i], p), 0);

/** Ramer-Douglas-Peucker in metres on a local flat projection. */
export function simplify(t: LatLng[], tolM = 40): LatLng[] {
  if (t.length < 3) return t.slice();
  const k = Math.cos((t[0].lat * Math.PI) / 180);
  const xy = t.map((p) => [p.lng * 111320 * k, p.lat * 110540]);
  const keep = new Array(t.length).fill(false);
  keep[0] = keep[t.length - 1] = true;
  const stack: [number, number][] = [[0, t.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = xy[a], [bx, by] = xy[b];
    const L = Math.hypot(bx - ax, by - ay) || 1;
    let far = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / L;
      if (d > far) [far, idx] = [d, i];
    }
    if (far > tolM) {
      keep[idx] = true;
      stack.push([a, idx], [idx, b]);
    }
  }
  return t.filter((_, i) => keep[i]);
}

/** Sea legs that retrace the track from the current position back to where it started. */
export function backLegs(track: LatLng[], from: LatLng, maxPts = 30): Leg[] {
  let pts = simplify(track, 40).reverse();
  if (pts.length > maxPts) pts = simplify(track, 120).reverse();
  // Skip waypoints already behind us (closer to us than to the next one along the way).
  while (pts.length > 1 && kmBetween(from, pts[1]) < kmBetween(pts[0], pts[1])) pts.shift();
  const legs: Leg[] = [];
  let prev: Pt = { ...from, name: tt("موقعي") };
  pts.forEach((p, i) => {
    const to: Pt = { ...p, name: i === pts.length - 1 ? tt("نقطة البداية") : tt("نقطة {0} من المسار", i + 1) };
    const km = kmBetween(prev, to);
    if (km * 1000 < 20 && i < pts.length - 1) return;
    legs.push({ mode: "sea", from: prev, to, km, nm: toNm(km), deg: bearing(prev, to) });
    prev = to;
  });
  return legs;
}

/** Anchor watch: metres from where the anchor was set. */
export const driftM = (anchor: LatLng, me: LatLng) => kmBetween(anchor, me) * 1000;

/** A circle as a polygon ring, for drawing the anchor's swing radius. */
export function circle(c: LatLng, radiusM: number, n = 48): [number, number][] {
  const k = Math.cos((c.lat * Math.PI) / 180);
  const ring: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * Math.PI;
    ring.push([c.lng + (Math.sin(a) * radiusM) / (111320 * k), c.lat + (Math.cos(a) * radiusM) / 110540]);
  }
  return ring;
}
