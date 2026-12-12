// Wrecks, obstructions and rocks at sea worldwide (OpenStreetMap / OpenSeaMap, built by
// tools/hazards/world.py in spaceexcelai/angler-data). Wrecks draw fish, so anglers want them;
// rocks and obstructions are hazards. Not a navigation chart: positions can be off or missing.
import { gunzipSync, strFromU8 } from "fflate";
import type { Box } from "./depth";
import { osmPack } from "./osmPack";

export const HAZARD_PACKS = "https://github.com/spaceexcelai/angler-data/releases/download/hazards-osm-v1";
export const HAZARD_MIN_ZOOM = 8;

export type HazardKind = "w" | "o" | "r";
export type HazardLevel = "awash" | "covers" | "dry" | "submerged";
export type HazardInfo = { depth?: number; level?: HazardLevel; danger?: 1; cat?: string };
export type Hazard = { kind: HazardKind; name: string; nameEn: string; lat: number; lng: number; info: HazardInfo };
type Row = [HazardKind, string, string, number, number, HazardInfo?];

export const HAZARD_KIND_NAME: Record<HazardKind, string> = { w: "حطام سفينة", o: "عائق مغمور", r: "صخرة" };
export const HAZARD_LEVEL_NAME: Record<HazardLevel, string> = {
  awash: "على مستوى سطح الماء",
  covers: "يغمره المد ويظهر في الجزر",
  dry: "ظاهر فوق الماء دائما",
  submerged: "مغمور دائما",
};

export function parseHazardTile(gz: Uint8Array): Hazard[] {
  const { rows } = JSON.parse(strFromU8(gunzipSync(gz))) as { rows: Row[] };
  return rows
    .filter((r) => Array.isArray(r) && "wor".includes(r[0]) && Number.isFinite(r[3]) && Number.isFinite(r[4]))
    .map(([kind, name, nameEn, lat, lng, info]) => ({ kind, name: name ?? "", nameEn: nameEn ?? "", lat, lng, info: info ?? {} }));
}

/** Dangerous ones are drawn last, on top. */
export function hazardsGeoJSON(list: Hazard[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: list
      .map((h, i): GeoJSON.Feature => ({
        type: "Feature",
        id: i,
        properties: {
          i,
          kind: h.kind,
          danger: h.info.danger ? 1 : 0,
          // Short label when zoomed in: the name, else the depth over it.
          label: h.name || h.nameEn || (h.info.depth != null ? `${h.info.depth} m` : ""),
        },
        geometry: { type: "Point", coordinates: [h.lng, h.lat] },
      }))
      .sort((a, b) => (a.properties!.danger as number) - (b.properties!.danger as number)),
  };
}

const pack = osmPack({ base: HAZARD_PACKS, dir: "hazards", minZoom: HAZARD_MIN_ZOOM, parse: parseHazardTile });
export const hazardsForView = (lng: number, lat: number, zoom: number, view?: Box | null) => pack.forView(lng, lat, zoom, view);
export const _resetHazards = () => pack.reset();
