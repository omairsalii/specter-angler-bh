// Map search: coordinates typed by hand, and place results from Photon (OpenStreetMap data).
import type { LatLng } from "./geo";

export type Hit = { name: string; sub: string; lat: number; lng: number; kind: "spot" | "coords" | "place" };

const toAscii = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٫/g, ".").replace(/،/g, ",");

/** "26.21, 50.61", "26 12.6N 50 36.6E", "N26°12.600' E050°36.600'" -> point in the Gulf region, or null. */
export function parseCoords(text: string): LatLng | null {
  const t = toAscii(text).toUpperCase().replace(/[°'"′″]/g, " ");
  const parts = t.match(/[NS]?\s*-?\d+(?:\.\d+)?(?:\s+\d+(?:\.\d+)?)?\s*[NSEW]?/g)?.map((p) => p.trim()).filter(Boolean);
  if (!parts || parts.length !== 2) return null;
  const val = (p: string) => {
    const hemi = (p.match(/[NSEW]/) ?? [""])[0];
    const nums = p.replace(/[NSEW]/g, "").trim().split(/\s+/).map(Number);
    let v = Math.abs(nums[0]) + (nums[1] ?? 0) / 60;
    if (nums[0] < 0 || hemi === "S" || hemi === "W") v = -v;
    return { v, hemi };
  };
  let [a, b] = parts.map(val);
  if (a.hemi === "E" || a.hemi === "W" || b.hemi === "N" || b.hemi === "S") [a, b] = [b, a];
  const lat = a.v, lng = b.v;
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> };

export function photonHits(json: { features?: PhotonFeature[] }): Hit[] {
  const seen = new Set<string>();
  const out: Hit[] = [];
  for (const f of json.features ?? []) {
    const p = f.properties;
    const name = p.name ?? p.street;
    if (!name) continue;
    const sub = [p.city ?? p.district ?? p.county, p.state, p.country].filter((x, i, a) => x && x !== name && a.indexOf(x) === i).join("، ");
    const key = `${name}|${sub}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, sub, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], kind: "place" });
  }
  return out;
}

/** Arabian Peninsula, the Gulf, the Red Sea and the Arabian Sea. */
export const SEARCH_BBOX = "34,12,62,32";

export const photonUrl = (q: string, near?: LatLng) =>
  `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&bbox=${SEARCH_BBOX}` +
  (near ? `&lat=${near.lat.toFixed(3)}&lon=${near.lng.toFixed(3)}` : "");
