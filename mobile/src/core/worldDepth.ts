// World coastal depth packs (GEBCO_2026, built by tools/depth/world_tiles.py): one gzip file per
// 5° tile with a shelf, downloaded the first time the map looks there and kept for use at sea.
import { gunzipSync } from "fflate";
import { DepthGrid, type Box, type DepthData, type DepthIndex, type DepthLookup } from "./depth";

export const DEPTH_PACKS = "https://github.com/omairsalii/specter-angler-bh/releases/download/depth-gebco2026-v1";
export const DEPTH_TILE = 5;

const wrap = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;
const floorT = (x: number) => Math.floor(x / DEPTH_TILE) * DEPTH_TILE;
export const depthKey = (lat: number, lng: number) => `${floorT(lat)}_${floorT(wrap(lng))}`;

/** Tiles to load for the view: those on screen (up to 4), else just the one under the centre. */
export function depthKeys(lng: number, lat: number, view?: Box | null): string[] {
  const centre = depthKey(lat, lng);
  if (!view) return [centre];
  const [w, s, e, n] = view;
  const out = new Set<string>([centre]);
  for (let la = floorT(s); la <= n; la += DEPTH_TILE) {
    for (let lo = floorT(w); lo <= e; lo += DEPTH_TILE) out.add(depthKey(la, lo));
  }
  return out.size <= 4 ? [...out] : [centre];
}

/** gzip( uint32 LE json length | json {idx, bands, contours} | uint8 depth grid ). */
export function parseDepthTile(gz: Uint8Array): DepthData {
  const bytes = gunzipSync(gz);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = dv.getUint32(0, true);
  const j = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))) as {
    idx: DepthIndex & { box: Box };
    bands: GeoJSON.FeatureCollection;
    contours: GeoJSON.FeatureCollection;
  };
  return { bands: j.bands, contours: j.contours, grid: new DepthGrid(j.idx, bytes.slice(4 + n)), boxes: [j.idx.box] };
}

/** Several tiles drawn together; "depth here" asks each tile in turn. */
export function mergeDepth(list: DepthData[]): DepthData {
  if (list.length === 1) return list[0];
  const grid: DepthLookup = {
    at: (lat, lng) => {
      for (const d of list) {
        const v = d.grid.at(lat, lng);
        if (v != null) return v;
      }
      return null;
    },
  };
  return {
    bands: { type: "FeatureCollection", features: list.flatMap((d) => d.bands.features) },
    contours: { type: "FeatureCollection", features: list.flatMap((d) => d.contours.features) },
    grid,
    boxes: list.flatMap((d) => d.boxes),
  };
}
