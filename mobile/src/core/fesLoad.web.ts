import { Asset } from "expo-asset";
import index from "../data/fes-gulf/index.json";
import { FesGrid, type FesIndex } from "./fesGrid";

export async function loadFes(): Promise<FesGrid> {
  const asset = Asset.fromModule(require("../data/fes-gulf/consts.bin"));
  const buf = await (await fetch(asset.uri)).arrayBuffer();
  return new FesGrid(index as unknown as FesIndex, new Int16Array(buf));
}
