import { Asset } from "expo-asset";
import index from "../data/depth/grid.json";
import { DepthGrid, GULF_BOX, type DepthData, type DepthIndex } from "./depth";

const url = (mod: number) => Asset.fromModule(mod).uri;

export async function loadDepth(): Promise<DepthData> {
  const [b, c, g] = await Promise.all([
    fetch(url(require("../data/depth/bands.geojson"))).then((r) => r.json()),
    fetch(url(require("../data/depth/contours.geojson"))).then((r) => r.json()),
    fetch(url(require("../data/depth/grid.bin"))).then((r) => r.arrayBuffer()),
  ]);
  return { bands: b, contours: c, grid: new DepthGrid(index as DepthIndex, new Uint8Array(g)), boxes: [GULF_BOX] };
}
