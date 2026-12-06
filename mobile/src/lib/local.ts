// Local-first storage: the angler's spots and calibrations live on the device.
// The optional account (later) syncs these same records to Supabase.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { kmBetween } from "../core/geo";

export type Spot = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: "user" | "boat" | "offshore";
  notes?: string;
  createdAt: number;
  updatedAt: number;
};

export type TideCal = { lat: number; lng: number; name: string; offs: number[] };

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const s = await AsyncStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, v: unknown) => AsyncStorage.setItem(key, JSON.stringify(v));

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const spotsStore = {
  all: () => read<Spot[]>("sa.spots", []),
  async add(s: Pick<Spot, "name" | "lat" | "lng"> & Partial<Spot>) {
    const list = await spotsStore.all();
    const now = Date.now();
    const spot: Spot = { kind: "user", ...s, id: newId(), createdAt: now, updatedAt: now };
    await write("sa.spots", [spot, ...list]);
    return spot;
  },
  async remove(id: string) {
    await write("sa.spots", (await spotsStore.all()).filter((s) => s.id !== id));
  },
};

/** Per-spot tide calibration from the angler's own observations (same rule as the web app: within 1.5 km). */
export const tideCalStore = {
  all: () => read<TideCal[]>("sa.tidecal", []),
  async offsetAt(lat: number, lng: number) {
    const c = (await tideCalStore.all()).find((x) => kmBetween({ lat, lng }, x) < 1.5);
    if (!c?.offs.length) return 0;
    return Math.round(c.offs.reduce((a, b) => a + b, 0) / c.offs.length);
  },
};
