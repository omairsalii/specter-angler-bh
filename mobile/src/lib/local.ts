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
  /** Id of the cloud copy, once the optional account has synced it. */
  remoteId?: string;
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
    const all = await spotsStore.all();
    const gone = all.find((s) => s.id === id);
    await write("sa.spots", all.filter((s) => s.id !== id));
    if (gone?.remoteId) {
      const q = await read<string[]>("sa.spots.deleted", []);
      await write("sa.spots.deleted", [...q, gone.remoteId]);
    }
  },
  replaceAll: (list: Spot[]) => write("sa.spots", list),
  deletedQueue: () => read<string[]>("sa.spots.deleted", []),
  clearDeleted: () => write("sa.spots.deleted", []),
};

/** Per-spot tide calibration from the angler's own observations (same rule as the web app: within 1.5 km). */
export const tideCalStore = {
  all: () => read<TideCal[]>("sa.tidecal", []),
  async offsetAt(lat: number, lng: number) {
    const c = (await tideCalStore.all()).find((x) => kmBetween({ lat, lng }, x) < 1.5);
    if (!c?.offs.length) return 0;
    return Math.round(c.offs.reduce((a, b) => a + b, 0) / c.offs.length);
  },
  /** Add one observation (minutes); the last five per place are averaged. */
  async add(lat: number, lng: number, name: string, off: number) {
    const all = await tideCalStore.all();
    const c = all.find((x) => kmBetween({ lat, lng }, x) < 1.5);
    if (c) c.offs = [...c.offs, off].slice(-5);
    else all.push({ lat, lng, name, offs: [off] });
    await write("sa.tidecal", all);
  },
  async clear(lat: number, lng: number) {
    await write("sa.tidecal", (await tideCalStore.all()).filter((x) => kmBetween({ lat, lng }, x) >= 1.5));
  },
};

// ---------------------------------------------------------------- trip log
export type TripConditions = {
  score: number;
  tideState: string;
  wind: number | null;
  wave: number | null;
  sst: number | null;
  moon: string;
};

export type Trip = {
  id: string;
  at: number; // when the trip happened
  spotId?: string;
  spotName: string;
  lat: number;
  lng: number;
  lure: string;
  color: string;
  fish: string; // species id, "other" or "" (nothing caught)
  count: number;
  note: string;
  photos: string[]; // local file URIs (data URLs on web preview)
  conditions?: TripConditions;
  createdAt: number;
};

export const tripsStore = {
  all: () => read<Trip[]>("sa.trips", []),
  async add(t: Omit<Trip, "id" | "createdAt">) {
    const trip: Trip = { ...t, id: newId(), createdAt: Date.now() };
    const list = await tripsStore.all();
    await write("sa.trips", [trip, ...list].sort((a, b) => b.at - a.at));
    return trip;
  },
  async remove(id: string) {
    const list = await tripsStore.all();
    const gone = list.find((t) => t.id === id);
    await write("sa.trips", list.filter((t) => t.id !== id));
    return gone;
  },
};

export type Track = { id: string; name: string; startedAt: number; endedAt?: number; maxKn?: number; craft?: string; points: { lat: number; lng: number }[] };

/** Recorded tracks (the way out), newest first; the last 20 are kept. */
export const tracksStore = {
  all: () => read<Track[]>("sa.tracks", []),
  async save(t: Omit<Track, "id"> & { id?: string }) {
    const list = await tracksStore.all();
    const track: Track = { ...t, id: t.id ?? newId() };
    await write("sa.tracks", [track, ...list.filter((x) => x.id !== track.id)].slice(0, 20));
    return track;
  },
  async remove(id: string) {
    await write("sa.tracks", (await tracksStore.all()).filter((x) => x.id !== id));
  },
  get: async (id: string) => (await tracksStore.all()).find((x) => x.id === id) ?? null,
};

/** The angler's own tackle, so lure advice fits his rod. */
export type MyGear = { min?: number; max?: number; reel?: number; pe?: number; leader?: number };
export const gearStore = {
  get: () => read<MyGear | null>("sa.gear", null),
  set: (g: MyGear | null) => write("sa.gear", g),
};
export const checklistStore = {
  get: () => read<string[]>("sa.checklist", []),
  set: (v: string[]) => write("sa.checklist", v),
};
