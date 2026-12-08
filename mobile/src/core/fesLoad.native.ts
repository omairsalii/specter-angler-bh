// Loads the bundled FES2022 tide constants on the phone (works offline: the files ship inside the app).
// Three areas: the Gulf (and Gulf of Oman), the Saudi Red Sea coast, and Oman's Arabian Sea coast.
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import gulf from "../data/fes-gulf/index.json";
import redsea from "../data/fes-redsea/index.json";
import arabian from "../data/fes-arabian/index.json";
import { FesGrid, type FesIndex } from "./fesGrid";

async function grid(index: unknown, mod: number) {
  const asset = Asset.fromModule(mod);
  await asset.downloadAsync();
  const bytes = await new File(asset.localUri ?? asset.uri).bytes();
  return new FesGrid(index as FesIndex, new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2));
}

export async function loadFes(): Promise<FesGrid[]> {
  return Promise.all([
    grid(gulf, require("../data/fes-gulf/consts.bin")),
    grid(redsea, require("../data/fes-redsea/consts.bin")),
    grid(arabian, require("../data/fes-arabian/consts.bin")),
  ]);
}
