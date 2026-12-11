// Marinas, marine fuel, slipways and named harbours worldwide (OpenStreetMap, built by
// tools/harbours/world.py in spaceexcelai/angler-data): one gzip JSON per 5° tile, downloaded
// the first time the map looks there and kept on the phone for use offline.
import { gunzipSync, strFromU8 } from "fflate";
import type { Box } from "./depth";
import { depthKeys } from "./worldDepth";

export const HARBOUR_PACKS = "https://github.com/spaceexcelai/angler-data/releases/download/harbours-osm-v1";
/** Below this zoom the pins would only clutter the map. */
export const HARBOUR_MIN_ZOOM = 7;

export type HarbourKind = "m" | "f" | "s" | "h";
export type HarbourInfo = { fuel?: 1; phone?: string; web?: string; hours?: string; berths?: string; operator?: string };
export type Harbour = { kind: HarbourKind; name: string; nameEn: string; lat: number; lng: number; info: HarbourInfo };
type Row = [HarbourKind, string, string, number, number, HarbourInfo?];

export function parseHarbourTile(gz: Uint8Array): Harbour[] {
  const { rows } = JSON.parse(strFromU8(gunzipSync(gz))) as { rows: Row[] };
  return rows
    .filter((r) => Array.isArray(r) && "mfsh".includes(r[0]) && Number.isFinite(r[3]) && Number.isFinite(r[4]))
    .map(([kind, name, nameEn, lat, lng, info]) => ({ kind, name: name ?? "", nameEn: nameEn ?? "", lat, lng, info: info ?? {} }));
}

/** Pins for the map: fuel first so it is drawn on top of a marina at the same spot. */
export function harboursGeoJSON(list: Harbour[]): GeoJSON.FeatureCollection {
  const order: Record<HarbourKind, number> = { s: 0, h: 1, m: 2, f: 3 };
  return {
    type: "FeatureCollection",
    features: list
      .map((h, i): GeoJSON.Feature => ({
        type: "Feature",
        id: i,
        // i is the index in `list`, so a tap finds the harbour again.
        properties: { i, kind: h.kind, name: h.name || h.nameEn, fuel: h.kind === "f" || h.info.fuel ? 1 : 0 },
        geometry: { type: "Point", coordinates: [h.lng, h.lat] },
      }))
      .sort((a, b) => order[a.properties!.kind as HarbourKind] - order[b.properties!.kind as HarbourKind]),
  };
}

const tiles = new Map<string, Harbour[] | null>();
const loading = new Map<string, Promise<void>>();
function loadTile(key: string): Promise<void> {
  if (tiles.has(key)) return Promise.resolve();
  let p = loading.get(key);
  if (!p) {
    p = (async () => {
      const { loadHarbourTile } = await import("./harboursLoad");
      const gz = await loadHarbourTile(key);
      if (!gz) return; // none there, or offline: try again on a later look
      try {
        tiles.set(key, parseHarbourTile(gz));
      } catch {
        (await import("./harboursLoad")).dropHarbourTile(key); // a cut download: fetch it again next time
      }
    })().finally(() => loading.delete(key));
    loading.set(key, p);
  }
  return p;
}

let last: { k: string; list: Harbour[] } | null = null;
/** Harbours around the view (up to 4 tiles), or null when zoomed out or nothing is there. */
export async function harboursForView(lng: number, lat: number, zoom: number, view?: Box | null): Promise<Harbour[] | null> {
  if (zoom < HARBOUR_MIN_ZOOM) return null;
  const keys = depthKeys(lng, lat, view);
  await Promise.all(keys.map(loadTile));
  const have = keys.filter((k) => tiles.get(k));
  if (!have.length) return null;
  const k = have.join("|");
  if (last?.k !== k) last = { k, list: have.flatMap((x) => tiles.get(x) ?? []) };
  return last.list;
}

/** For tests. */
export const HARBOUR_KIND_NAME: Record<HarbourKind, string> = { m: "مرسى", f: "وقود بحري", s: "منزل قوارب", h: "ميناء" };

export function _resetHarbours() {
  tiles.clear();
  loading.clear();
  last = null;
}
