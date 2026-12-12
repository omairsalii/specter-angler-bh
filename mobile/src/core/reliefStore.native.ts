import { Directory, File, Paths } from "expo-file-system";

// The images are rebuilt if the phone clears its cache, so the cache folder is the right place.
const dir = () => {
  const d = new Directory(Paths.cache, "relief");
  if (!d.exists) d.create({ intermediates: true });
  return d;
};

export async function reliefUrl(id: string, make: () => Uint8Array): Promise<string | null> {
  const f = new File(dir(), `${id}.png`);
  if (!f.exists) {
    await new Promise((r) => setTimeout(r, 50)); // let the map draw first
    const tmp = new File(dir(), `${id}.tmp`);
    if (tmp.exists) tmp.delete();
    tmp.create();
    tmp.write(make());
    tmp.move(f);
  }
  return f.uri;
}
