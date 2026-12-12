import { Directory, File, Paths } from "expo-file-system";

// OpenStreetMap packs (5° tiles, gzip JSON) downloaded from a GitHub release when the map first
// looks there, kept on the phone for use offline, and refreshed after a month when online.
const STALE = 30 * 864e5;

export function packLoader(base: string, name: string) {
  const dir = () => {
    const d = new Directory(Paths.document, name);
    if (!d.exists) d.create({ intermediates: true });
    return d;
  };

  let index: Promise<Set<string> | null> | null = null;
  function tiles(): Promise<Set<string> | null> {
    if (!index) {
      index = (async () => {
        const f = new File(dir(), "index.json");
        try {
          if (!f.exists || Date.now() - (f.modificationTime ?? 0) > STALE) {
            const tmp = new File(dir(), "index.new.json");
            if (tmp.exists) tmp.delete();
            await File.downloadFileAsync(`${base}/index.json`, tmp);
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

  /** The tile's bytes (from the phone, else downloaded and kept), or null when there is none. */
  async function load(key: string): Promise<Uint8Array | null> {
    const f = new File(dir(), `${key}.json.gz`);
    const old = f.exists && Date.now() - (f.modificationTime ?? 0) > STALE;
    if (!f.exists || old) {
      const t = await tiles();
      if (!t || !t.has(key))
        return f.exists ? f.bytes().catch(() => null) : null;
      const tmp = new File(dir(), `${key}.new`);
      try {
        if (tmp.exists) tmp.delete();
        await File.downloadFileAsync(`${base}/${key}.json.gz`, tmp);
        if (f.exists) f.delete();
        tmp.move(f);
      } catch {
        if (!f.exists) return null; // offline and never fetched
      }
    }
    try {
      return await f.bytes();
    } catch {
      return null;
    }
  }

  function drop(key: string) {
    try {
      const f = new File(dir(), `${key}.json.gz`);
      if (f.exists) f.delete();
    } catch {
      // nothing to do
    }
  }

  return { load, drop };
}
