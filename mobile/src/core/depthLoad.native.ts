import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import index from "../data/depth/grid.json";
import { DepthGrid, GULF_BOX, type DepthData, type DepthIndex } from "./depth";

async function file(mod: number) {
  const a = Asset.fromModule(mod);
  await a.downloadAsync();
  return new File(a.localUri ?? a.uri);
}

export async function loadDepth(): Promise<DepthData> {
  const [b, c, g] = await Promise.all([
    file(require("../data/depth/bands.geojson")),
    file(require("../data/depth/contours.geojson")),
    file(require("../data/depth/grid.bin")),
  ]);
  const bytes = await g.bytes();
  return { bands: JSON.parse(await b.text()), contours: JSON.parse(await c.text()), grid: new DepthGrid(index as DepthIndex, bytes), boxes: [GULF_BOX] };
}
