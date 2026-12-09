// World coastal tide packs (FES2022, built by tools/fes/global_tiles.py): one file per 10° tile,
// downloaded the first time someone fishes there and kept on the phone for offline use.
import { FesGrid, type FesIndex } from "./fesGrid";

export const TIDE_PACKS = "https://github.com/omairsalii/specter-angler-bh/releases/download/tides-fes2022-v1";
export const TILE_DEG = 10;

export const tileKey = (lat: number, lng: number) => {
  const x = ((((lng + 180) % 360) + 360) % 360) - 180;
  return `${Math.floor(lat / TILE_DEG) * TILE_DEG}_${Math.floor(x / TILE_DEG) * TILE_DEG}`;
};

/** uint32 LE json length | json (FesIndex) | int16 LE records. */
export function parseTile(bytes: Uint8Array): FesGrid {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = dv.getUint32(0, true);
  const idx = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))) as FesIndex;
  const body = bytes.slice(4 + n); // copy so the int16 view is aligned
  return new FesGrid(idx, new Int16Array(body.buffer, body.byteOffset, body.byteLength / 2));
}
