// Node / tests: read the file from disk.
import fs from "node:fs";
import path from "node:path";
import { FesGrid, type FesIndex } from "./fesGrid";

export async function loadFes(): Promise<FesGrid> {
  const dir = path.join(__dirname, "../data/fes-gulf");
  const idx = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")) as FesIndex;
  const buf = fs.readFileSync(path.join(dir, "consts.bin"));
  return new FesGrid(idx, new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2));
}
