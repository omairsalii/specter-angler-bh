// Sea depth in the Gulf from the GEBCO grid (public domain), bundled so it works offline at sea.
// A guide to the sea floor only: not a navigation chart, and shoals move.
import { tt } from "../i18n";
export type DepthIndex = { s: number; w: number; dlat: number; dlon: number; rows: number; cols: number; source: string; box?: Box };
/** [west, south, east, north] in degrees. */
export type Box = [number, number, number, number];
export type DepthLookup = { at(lat: number, lng: number): number | null };
export type DepthData = { bands: GeoJSON.FeatureCollection; contours: GeoJSON.FeatureCollection; grid: DepthLookup; boxes: Box[] };

/** The Gulf layer bundled with the app (works offline from the first launch). */
export const GULF_BOX: Box = [47.5, 22.5, 60, 30.6];
export const inBox = (b: Box, lng: number, lat: number) => lng > b[0] && lat > b[1] && lng < b[2] && lat < b[3];
/** Does this depth data draw the sea at this point (so the Esri relief can stay off)? */
export const depthCovers = (d: DepthData | null | undefined, lng: number, lat: number) => !!d && d.boxes.some((b) => inBox(b, lng, lat));

export class DepthGrid {
  constructor(private idx: DepthIndex, private d: Uint8Array) {}
  /** Depth in metres (0 = land or drying), or null outside the Gulf grid. */
  at(lat: number, lng: number): number | null {
    const { s, w, dlat, dlon, rows, cols } = this.idx;
    const r = Math.round((lat - s) / dlat), c = Math.round((lng - w) / dlon);
    if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
    return this.d[r * cols + c];
  }
}

/** Shallow is pale, deep is dark. Index -1 is drying shoal (fasht). */
export const DEPTH_COLORS: Record<string, string> = {
  "-1": "#e2cf9c", "0": "#cfeff0", "1": "#a9e1e6", "2": "#7fcbd6", "3": "#55afc4",
  "4": "#3790ae", "5": "#237396", "6": "#165a7e", "7": "#0d4466",
};
export const DEPTH_LEGEND: [string, string][] = [
  ["-1", tt("يجف")], ["0", "2"], ["1", "5"], ["2", "10"], ["3", "20"], ["4", "30"], ["5", "50"], ["6", "80"], ["7", "+80"],
];

export function depthText(m: number | null): string | null {
  if (m == null) return null;
  if (m === 0) return tt("ضحل جدا أو يابسة");
  return tt("العمق تقريبا {0} م", m);
}

let data: DepthData | null = null;
let loading: Promise<DepthData | null> | null = null;
export function ensureDepth(): Promise<DepthData | null> {
  if (data) return Promise.resolve(data);
  if (!loading) {
    loading = import("./depthLoad")
      .then((m) => m.loadDepth())
      .then((d) => (data = d))
      .catch(() => {
        loading = null;
        return null;
      });
  }
  return loading;
}
export const depthNow = () => data;

// World coastal packs (GEBCO_2026, tools/depth/world_tiles.py), downloaded for where the map looks.
const world = new Map<string, DepthData | null>();
const worldLoading = new Map<string, Promise<void>>();
let merged: { k: string; d: DepthData } | null = null;

function loadWorld(key: string): Promise<void> {
  if (world.has(key)) return Promise.resolve();
  if (!worldLoading.has(key)) {
    worldLoading.set(
      key,
      Promise.all([import("./worldDepth"), import("./worldDepthLoad")])
        .then(([w, l]) =>
          l.loadDepthTile(key).then((b) => {
            if (!b) return null;
            try {
              return w.parseDepthTile(b);
            } catch {
              l.dropDepthTile(key);
              throw new Error("bad pack");
            }
          }),
        )
        .then((d) => void world.set(key, d))
        .catch(() => undefined)
        .finally(() => worldLoading.delete(key)),
    );
  }
  return worldLoading.get(key)!;
}

/**
 * Depth for the map view: the bundled Gulf layer inside the Gulf, else the world packs for the
 * tiles on screen (zoomed in to a coast), else null (the Esri relief alone).
 */
export async function depthForView(lng: number, lat: number, zoom: number, view?: Box | null): Promise<DepthData | null> {
  if (inBox(GULF_BOX, lng, lat)) return ensureDepth();
  if (zoom < 6) return null;
  const { depthKeys, mergeDepth } = await import("./worldDepth");
  const keys = depthKeys(lng, lat, view);
  await Promise.all(keys.map(loadWorld));
  const k = keys.filter((x) => world.get(x)).join("|");
  if (!k) return null;
  if (merged?.k !== k) merged = { k, d: mergeDepth(keys.map((x) => world.get(x)).filter((x): x is DepthData => !!x)) };
  return merged.d;
}
