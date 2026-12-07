// Loads the bundled FES2022 Gulf constants on the phone (works offline: the file ships inside the app).
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import index from "../data/fes-gulf/index.json";
import { FesGrid, type FesIndex } from "./fesGrid";

export async function loadFes(): Promise<FesGrid> {
  const asset = Asset.fromModule(require("../data/fes-gulf/consts.bin"));
  await asset.downloadAsync();
  const bytes = await new File(asset.localUri ?? asset.uri).bytes();
  return new FesGrid(index as unknown as FesIndex, new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2));
}
