import type { Spot } from "../../lib/local";

/** Free vector base map (OpenFreeMap, OpenStreetMap data). No key. */
export const BASE_STYLE = "https://tiles.openfreemap.org/styles/liberty";

/** OpenSeaMap sea marks overlay: buoys, beacons, lights, harbour marks. */
export const SEAMARK_TILES = ["https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png"];

/**
 * Depth shading from the GEBCO grid (public domain), as WMS images cut into map tiles.
 * A guide to the sea floor only: GEBCO is not a navigation chart.
 */
export const DEPTH_TILES = [
  "https://wms.gebco.net/mapserv?service=WMS&request=GetMap&version=1.3.0&layers=GEBCO_LATEST_2&styles=" +
    "&crs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256&format=image/png",
];

export const ATTRIBUTION = "© OpenStreetMap · OpenFreeMap · OpenSeaMap · GEBCO";

export const GULF_START = { center: [50.55, 26.1] as [number, number], zoom: 9.2 };

export type SpotMapProps = {
  spots: Spot[];
  selectedId?: string;
  pending?: { lat: number; lng: number } | null;
  seamarks: boolean;
  depth: boolean;
  focus?: { lat: number; lng: number; key: string } | null;
  /** Live position of the angler, drawn as a blue dot. */
  me?: { lat: number; lng: number } | null;
  /** While guiding to a spot: a dashed line from the angler to it, and the camera follows the angler. */
  route?: { from: { lat: number; lng: number }; to: { lat: number; lng: number } } | null;
  follow?: boolean;
  /** Fit both points on screen once (start of guidance). */
  fit?: { a: { lat: number; lng: number }; b: { lat: number; lng: number }; key: string } | null;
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

export function meGeoJSON(me: SpotMapProps["me"]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: me ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [me.lng, me.lat] } }] : [],
  };
}

export function routeGeoJSON(r: SpotMapProps["route"]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: r
      ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[r.from.lng, r.from.lat], [r.to.lng, r.to.lat]] } }]
      : [],
  };
}

export const ME_CIRCLE_PAINT = {
  "circle-radius": 8,
  "circle-color": "#3b82f6",
  "circle-stroke-width": 3,
  "circle-stroke-color": "#ffffff",
} as const;

export const ROUTE_LINE_PAINT = {
  "line-color": "#f1c40f",
  "line-width": 3,
  "line-dasharray": [2, 2],
} as const;

export const fitBox = (f: NonNullable<SpotMapProps["fit"]>): [number, number, number, number] => [
  Math.min(f.a.lng, f.b.lng), Math.min(f.a.lat, f.b.lat), Math.max(f.a.lng, f.b.lng), Math.max(f.a.lat, f.b.lat),
];
// Room for the pills on top and the guidance sheet at the bottom.
export const FIT_PADDING = { top: 220, right: 40, bottom: 300, left: 40 };
