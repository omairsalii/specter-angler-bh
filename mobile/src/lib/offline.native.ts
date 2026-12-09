// Map areas saved on the phone, so the map still shows at sea with no signal.
import { OfflineManager } from "@maplibre/maplibre-react-native";
import { BASE_STYLE } from "../features/map/mapConfig";
import { tt } from "../i18n";

export type Area = { id: string; name: string; percent: number; done: boolean; sizeMb: number };
export const OFFLINE_SUPPORTED = true;

OfflineManager.setTileCountLimit(60000);

export async function listAreas(): Promise<Area[]> {
  const packs = await OfflineManager.getPacks();
  return Promise.all(
    packs.map(async (p) => {
      const s = await p.status().catch(() => null);
      return {
        id: p.id,
        name: String(p.metadata?.name ?? tt("منطقة")),
        percent: s ? Math.round(s.percentage) : 0,
        done: s?.state === "complete",
        sizeMb: s ? +(s.completedResourceSize / 1048576).toFixed(1) : 0,
      };
    }),
  );
}

/** Download the area [w, s, e, n] at zooms 6 to 13 (enough to read the coast, reefs and harbours). */
export async function saveArea(name: string, b: [number, number, number, number], onProgress: (pct: number) => void): Promise<void> {
  await OfflineManager.createPack(
    { mapStyle: BASE_STYLE, bounds: b, minZoom: 6, maxZoom: 13, metadata: { name, savedAt: Date.now() } },
    (_p, st) => onProgress(Math.round(st.percentage)),
    () => onProgress(-1),
  );
}

export const deleteArea = (id: string) => OfflineManager.deletePack(id);

/** Rough tile count for the zoom range, to warn before a huge download. */
export function tileEstimate(b: [number, number, number, number]): number {
  let n = 0;
  for (let z = 6; z <= 13; z++) {
    const k = 2 ** z;
    const x = (lng: number) => ((lng + 180) / 360) * k;
    const y = (lat: number) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * k;
    n += (Math.floor(x(b[2])) - Math.floor(x(b[0])) + 1) * (Math.floor(y(b[1])) - Math.floor(y(b[3])) + 1);
  }
  return n;
}
