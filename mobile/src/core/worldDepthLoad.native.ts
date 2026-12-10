import { Directory, File, Paths } from "expo-file-system";
import { DEPTH_PACKS } from "./worldDepth";

const dir = () => {
  const d = new Directory(Paths.document, "depth");
  if (!d.exists) d.create({ intermediates: true });
  return d;
};

// Which tiles exist, so open sea and inland tiles are not asked for again and again.
let index: Promise<Set<string> | null> | null = null;
function tiles(): Promise<Set<string> | null> {
  if (!index) {
    index = (async () => {
      const f = new File(dir(), "tiles-v2.json");
      try {
        if (!f.exists || Date.now() - (f.modificationTime ?? 0) > 30 * 864e5) {
          const tmp = new File(dir(), "index.new.json");
          if (tmp.exists) tmp.delete();
          await File.downloadFileAsync(`${DEPTH_PACKS}/index.json`, tmp);
          if (f.exists) f.delete();
          tmp.move(f);
        }
      } catch {
        // offline: use the copy on the phone, if any
      }
      try {
        const t = (JSON.parse(await f.text()) as { tiles: string[] }).tiles;
        if (!t.length) throw new Error("empty index");
        return new Set(t);
      } catch {
        if (f.exists) f.delete();
        index = null; // try again next time
        return null;
      }
    })();
  }
  return index;
}

/** The pack's bytes (from the phone, else downloaded and kept), or null when there is none. */
export async function loadDepthTile(key: string): Promise<Uint8Array | null> {
  const f = new File(dir(), `${key}.bin`);
  if (!f.exists) {
    const t = await tiles();
    if (!t || !t.has(key)) return null;
    try {
      await File.downloadFileAsync(`${DEPTH_PACKS}/${key}.bin`, f);
    } catch {
      return null;
    }
  }
  try {
    return await f.bytes();
  } catch {
    return null;
  }
}

/** Remove a pack that could not be read (a cut download), so the next look fetches it again. */
export function dropDepthTile(key: string) {
  try {
    const f = new File(dir(), `${key}.bin`);
    if (f.exists) f.delete();
  } catch {
    // nothing to do
  }
}
