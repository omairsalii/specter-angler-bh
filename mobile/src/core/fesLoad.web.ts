import { Asset } from "expo-asset";
import gulf from "../data/fes-gulf/index.json";
import redsea from "../data/fes-redsea/index.json";
import arabian from "../data/fes-arabian/index.json";
import { FesGrid, type FesIndex } from "./fesGrid";

async function grid(index: unknown, mod: number) {
  const buf = await (await fetch(Asset.fromModule(mod).uri)).arrayBuffer();
  return new FesGrid(index as FesIndex, new Int16Array(buf));
}

export async function loadFes(): Promise<FesGrid[]> {
  return Promise.all([
    grid(gulf, require("../data/fes-gulf/consts.bin")),
    grid(redsea, require("../data/fes-redsea/consts.bin")),
    grid(arabian, require("../data/fes-arabian/consts.bin")),
  ]);
}
