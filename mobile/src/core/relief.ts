// Sea-floor relief shading, worked out on the phone from the depth grid the app already has
// (GEBCO, 30 arc-seconds), so no new download is needed. Each depth box becomes one PNG laid over
// the depth colours: light where the floor faces the light, dark on slopes facing away. Land and
// drying ground stay clear. Made once per box and kept.
import { zlibSync } from "fflate";
import type { Box, DepthData, DepthLookup } from "./depth";

/** Grid step: the depth grids are 30″. */
export const RELIEF_STEP = 1 / 120;
/** Slopes in the sea are gentle and depths are whole metres, so the floor is stretched upward. */
const EXAGGERATION = 25;
// Light from the north-west (315°), as on printed charts, turned into the maths angle (from east, anticlockwise).
const AZ_MATH = ((450 - 315) * Math.PI) / 180;
const ALTITUDE = (45 * Math.PI) / 180;
const VERSION = "v1";

export type Relief = { width: number; height: number; rgba: Uint8Array };
export type ReliefImage = { id: string; url: string; coordinates: [[number, number], [number, number], [number, number], [number, number]] };

/** RGBA pixels for one box, top row = north. */
export function reliefImage(grid: DepthLookup, box: Box, step = RELIEF_STEP): Relief {
  const [w, s, e, n] = box;
  const width = Math.max(1, Math.round((e - w) / step));
  const height = Math.max(1, Math.round((n - s) / step));
  // Elevation (negative depth), NaN where there is no sea.
  const z = new Float32Array(width * height);
  for (let r = 0; r < height; r++) {
    const lat = n - (r + 0.5) * step;
    for (let c = 0; c < width; c++) {
      const d = grid.at(lat, w + (c + 0.5) * step);
      z[r * width + c] = d == null || d <= 0 ? NaN : -d;
    }
  }
  // A light 3×3 smoothing hides the 1 m steps in flat shallows.
  const sm = new Float32Array(width * height);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const i = r * width + c;
      if (Number.isNaN(z[i])) {
        sm[i] = NaN;
        continue;
      }
      let sum = 0, k = 0;
      for (let dr = -1; dr <= 1; dr++) {
        const rr = r + dr;
        if (rr < 0 || rr >= height) continue;
        for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc;
          if (cc < 0 || cc >= width) continue;
          const v = z[rr * width + cc];
          if (!Number.isNaN(v)) {
            sum += v;
            k++;
          }
        }
      }
      sm[i] = sum / k;
    }
  }
  const flat = Math.sin(ALTITUDE); // brightness of level ground
  const rgba = new Uint8Array(width * height * 4);
  const dy = step * 111320;
  for (let r = 0; r < height; r++) {
    const dx = dy * Math.cos(((n - (r + 0.5) * step) * Math.PI) / 180);
    for (let c = 0; c < width; c++) {
      const i = r * width + c;
      const v = sm[i];
      if (Number.isNaN(v)) continue; // transparent
      // Neighbours off the sea take the centre value, so the coast does not read as a cliff.
      const at = (rr: number, cc: number) => {
        if (rr < 0 || rr >= height || cc < 0 || cc >= width) return v;
        const x = sm[rr * width + cc];
        return Number.isNaN(x) ? v : x;
      };
      // Horn's method.
      const a = at(r - 1, c - 1), b = at(r - 1, c), cc_ = at(r - 1, c + 1);
      const d = at(r, c - 1), f = at(r, c + 1);
      const g = at(r + 1, c - 1), h = at(r + 1, c), ii = at(r + 1, c + 1);
      const gx = ((cc_ + 2 * f + ii) - (a + 2 * d + g)) / (8 * dx);
      const gy = ((g + 2 * h + ii) - (a + 2 * b + cc_)) / (8 * dy);
      const slope = Math.atan(EXAGGERATION * Math.hypot(gx, gy));
      const aspect = Math.atan2(gy, -gx);
      const shade = Math.sin(ALTITUDE) * Math.cos(slope) + Math.cos(ALTITUDE) * Math.sin(slope) * Math.cos(AZ_MATH - aspect);
      const diff = shade - flat;
      const p = i * 4;
      const tone = diff > 0 ? 255 : 0;
      rgba[p] = rgba[p + 1] = rgba[p + 2] = tone;
      rgba[p + 3] = Math.min(150, Math.round(Math.abs(diff) * (diff > 0 ? 260 : 420)));
    }
  }
  return { width, height, rgba };
}

// ---------------------------------------------------------------- PNG (RGBA, 8 bit)
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
export function encodePng({ width, height, rgba }: Relief): Uint8Array {
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let r = 0; r < height; r++) {
    raw[r * (width * 4 + 1)] = 0; // no filter
    raw.set(rgba.subarray(r * width * 4, (r + 1) * width * 4), r * (width * 4 + 1) + 1);
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8 bit, RGBA
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlibSync(raw, { level: 6 })), chunk("IEND", new Uint8Array())];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export const boxId = (b: Box) => `relief-${VERSION}-${b.map((x) => x.toFixed(3)).join("_")}`;
const corners = ([w, s, e, n]: Box): ReliefImage["coordinates"] => [[w, n], [e, n], [e, s], [w, s]];

const made = new Map<string, Promise<ReliefImage | null>>();
/** One image per depth box, made in the background the first time and kept on the phone. */
export async function reliefFor(d: DepthData): Promise<ReliefImage[]> {
  const { reliefUrl } = await import("./reliefStore");
  const list = await Promise.all(
    d.boxes.map((b) => {
      const id = boxId(b);
      let p = made.get(id);
      if (!p) {
        p = reliefUrl(id, () => encodePng(reliefImage(d.grid, b)))
          .then((url) => (url ? { id, url, coordinates: corners(b) } : null))
          .catch(() => null);
        p.then((x) => x || made.delete(id));
        made.set(id, p);
      }
      return p;
    }),
  );
  return list.filter((x): x is ReliefImage => !!x);
}
