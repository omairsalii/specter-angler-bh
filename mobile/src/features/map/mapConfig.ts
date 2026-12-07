import type { Spot } from "../../lib/local";

/** Free vector base map (OpenFreeMap, OpenStreetMap data). No key. */
export const BASE_STYLE = "https://tiles.openfreemap.org/styles/liberty";

/** OpenSeaMap sea marks overlay: buoys, beacons, lights, harbour marks. */
export const SEAMARK_TILES = ["https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png"];

export const ATTRIBUTION = "© OpenStreetMap · OpenFreeMap · OpenSeaMap";

export const GULF_START = { center: [50.55, 26.1] as [number, number], zoom: 9.2 };

export type SpotMapProps = {
  spots: Spot[];
  selectedId?: string;
  pending?: { lat: number; lng: number } | null;
  seamarks: boolean;
  focus?: { lat: number; lng: number; key: string } | null;
  onPressMap: (p: { lat: number; lng: number }) => void;
  onPressSpot: (id: string) => void;
};

export function spotsGeoJSON(spots: Spot[], selectedId?: string): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: spots.map((s) => ({
      type: "Feature",
      id: s.id,
      properties: { id: s.id, name: s.name, selected: s.id === selectedId ? 1 : 0 },
      geometry: { type: "Point", coordinates: [s.lng, s.lat] },
    })),
  };
}

export function pendingGeoJSON(p: SpotMapProps["pending"]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: p ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [p.lng, p.lat] } }] : [],
  };
}

// Same paint on native and web.
export const SPOT_CIRCLE_PAINT = {
  "circle-radius": ["case", ["==", ["get", "selected"], 1], 10, 7],
  "circle-color": ["case", ["==", ["get", "selected"], 1], "#f1c40f", "#2bb3c0"],
  "circle-stroke-width": 2,
  "circle-stroke-color": "#ffffff",
} as const;

export const PENDING_CIRCLE_PAINT = {
  "circle-radius": 9,
  "circle-color": "#ffffff",
  "circle-stroke-width": 3,
  "circle-stroke-color": "#2bb3c0",
} as const;
