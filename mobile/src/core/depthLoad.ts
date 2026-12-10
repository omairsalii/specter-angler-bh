// Node (tests): read the files from disk.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DepthGrid, GULF_BOX, type DepthData, type DepthIndex } from "./depth";

const dir = join(__dirname, "../data/depth");
export async function loadDepth(): Promise<DepthData> {
  const idx = JSON.parse(readFileSync(join(dir, "grid.json"), "utf8")) as DepthIndex;
  return {
    bands: JSON.parse(readFileSync(join(dir, "bands.geojson"), "utf8")),
    contours: JSON.parse(readFileSync(join(dir, "contours.geojson"), "utf8")),
    grid: new DepthGrid(idx, new Uint8Array(readFileSync(join(dir, "grid.bin")))),
    boxes: [GULF_BOX],
  };
}
