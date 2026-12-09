// Sea depth in the Gulf from the GEBCO grid (public domain), bundled so it works offline at sea.
// A guide to the sea floor only: not a navigation chart, and shoals move.
import { tt } from "../i18n";
export type DepthIndex = { s: number; w: number; dlat: number; dlon: number; rows: number; cols: number; source: string };
export type DepthData = { bands: GeoJSON.FeatureCollection; contours: GeoJSON.FeatureCollection; grid: DepthGrid };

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
