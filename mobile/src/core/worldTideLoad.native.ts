import { Directory, File, Paths } from "expo-file-system";
import { TIDE_PACKS } from "./worldTide";

const dir = () => {
  const d = new Directory(Paths.document, "tides");
  if (!d.exists) d.create({ intermediates: true });
  return d;
};

export function savedTiles(): string[] {
  try {
    return dir().list().map((f) => f.name.replace(/\.bin$/, ""));
  } catch {
    return [];
  }
}

export async function loadTile(key: string): Promise<Uint8Array | null> {
  const f = new File(dir(), `${key}.bin`);
  if (!f.exists) {
    try {
      await File.downloadFileAsync(`${TIDE_PACKS}/${key}.bin`, f);
    } catch {
      return null; // no coast in that tile, or offline
    }
  }
  try {
    return await f.bytes();
  } catch {
    return null;
  }
}
