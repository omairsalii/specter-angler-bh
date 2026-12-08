// Node / tests: read the files from disk.
import fs from "node:fs";
import path from "node:path";
import { FesGrid, type FesIndex } from "./fesGrid";

function grid(name: string) {
  const dir = path.join(__dirname, "../data", name);
  const idx = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8")) as FesIndex;
  const buf = fs.readFileSync(path.join(dir, "consts.bin"));
  return new FesGrid(idx, new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2));
}

export async function loadFes(): Promise<FesGrid[]> {
  return ["fes-gulf", "fes-redsea", "fes-arabian"].map(grid);
}
