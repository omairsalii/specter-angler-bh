// The angler's own names and photos for each fish (names differ from one coast to another).
// Kept on the device in the synchronous store so every screen can read them while drawing.
import { getSync, setSync } from "./kv";

type Map = Record<string, string>;
const read = (k: string): Map => {
  try {
    return JSON.parse(getSync(k) ?? "{}") as Map;
  } catch {
    return {};
  }
};
const put = (k: string, id: string, v: string | null) => {
  const m = read(k);
  if (v && v.trim()) m[id] = v.trim();
  else delete m[id];
  setSync(k, JSON.stringify(m));
};

export const myFishName = (id: string): string | null => read("sa.fishnames")[id] ?? null;
export const setMyFishName = (id: string, name: string | null) => put("sa.fishnames", id, name ? name.slice(0, 40) : null);
export const myFishPhoto = (id: string): string | null => read("sa.fishphotos")[id] ?? null;
export const setMyFishPhoto = (id: string, uri: string | null) => put("sa.fishphotos", id, uri);
