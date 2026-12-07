import { useEffect, useRef } from "react";
import { View } from "react-native";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MLMap, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  ATTRIBUTION, BASE_STYLE, DEPTH_TILES, GULF_START, ME_CIRCLE_PAINT, PENDING_CIRCLE_PAINT, ROUTE_LINE_PAINT, SEAMARK_TILES, SPOT_CIRCLE_PAINT,
  FIT_PADDING, fitBox, meGeoJSON, pendingGeoJSON, routeGeoJSON, spotsGeoJSON, type SpotMapProps,
} from "./mapConfig";

// Arabic labels need the RTL text plugin in maplibre-gl JS (native SDKs shape Arabic themselves).
// The map worker is copied to public/ on install (Metro does not bundle web workers).
let rtlRequested = false;
function ensureRtl() {
  if (rtlRequested) return;
  rtlRequested = true;
  maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
  try {
    maplibregl.setRTLTextPlugin("https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js", true);
  } catch {
    /* already set */
  }
}

export default function SpotMap({ spots, selectedId, pending, seamarks, depth, focus, me, route, follow, fit, onPressMap, onPressSpot }: SpotMapProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const map = useRef<MLMap | null>(null);
  const ready = useRef(false);
  const syncRef = useRef<() => void>(() => {});
  const cb = useRef({ onPressMap, onPressSpot });
  cb.current = { onPressMap, onPressSpot };

  useEffect(() => {
    if (!host.current) return;
    ensureRtl();
    const m = new maplibregl.Map({
      container: host.current,
      style: BASE_STYLE,
      center: GULF_START.center,
      zoom: GULF_START.zoom,
      attributionControl: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-left");
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), "top-left");
    m.addControl(new maplibregl.ScaleControl({}), "top-left");
    m.on("load", () => {
      m.addSource("depth", { type: "raster", tiles: DEPTH_TILES, tileSize: 256, maxzoom: 12 });
      m.addLayer({ id: "depth-layer", type: "raster", source: "depth", paint: { "raster-opacity": 0.55 }, layout: { visibility: "none" } });
      m.addSource("seamarks", { type: "raster", tiles: SEAMARK_TILES, tileSize: 256, maxzoom: 18 });
      m.addLayer({ id: "seamarks-layer", type: "raster", source: "seamarks" });
      m.addSource("route", { type: "geojson", data: routeGeoJSON(null) });
      m.addLayer({ id: "route-line", type: "line", source: "route", paint: ROUTE_LINE_PAINT as never });
      m.addSource("pending", { type: "geojson", data: pendingGeoJSON(null) });
      m.addLayer({ id: "pending-circle", type: "circle", source: "pending", paint: PENDING_CIRCLE_PAINT as never });
      m.addSource("spots", { type: "geojson", data: spotsGeoJSON([]) });
      m.addLayer({ id: "spots-circle", type: "circle", source: "spots", paint: SPOT_CIRCLE_PAINT as never });
      m.addLayer({
        id: "spots-label", type: "symbol", source: "spots",
        layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.4], "text-anchor": "top" },
        paint: { "text-color": "#ffffff", "text-halo-color": "#07141f", "text-halo-width": 1.5 },
      });
      m.addSource("me", { type: "geojson", data: meGeoJSON(null) });
      m.addLayer({ id: "me-circle", type: "circle", source: "me", paint: ME_CIRCLE_PAINT as never });
      ready.current = true;
      syncRef.current();
    });
    m.on("click", (e: MapMouseEvent) => {
      const hit = m.queryRenderedFeatures(e.point, { layers: ready.current ? ["spots-circle"] : [] })[0];
      const id = hit?.properties?.id;
      if (typeof id === "string") cb.current.onPressSpot(id);
      else cb.current.onPressMap({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });
    m.on("mouseenter", "spots-circle", () => (m.getCanvas().style.cursor = "pointer"));
    m.on("mouseleave", "spots-circle", () => (m.getCanvas().style.cursor = ""));
    map.current = m;
    return () => {
      ready.current = false;
      m.remove();
      map.current = null;
    };
  }, []);

  // Keep sources and visibility in step with props (also once the style has loaded).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const sync = () => {
      if (!ready.current) return;
      (m.getSource("spots") as GeoJSONSource | undefined)?.setData(spotsGeoJSON(spots, selectedId));
      (m.getSource("pending") as GeoJSONSource | undefined)?.setData(pendingGeoJSON(pending));
      (m.getSource("me") as GeoJSONSource | undefined)?.setData(meGeoJSON(me));
      (m.getSource("route") as GeoJSONSource | undefined)?.setData(routeGeoJSON(route));
      m.setLayoutProperty("seamarks-layer", "visibility", seamarks ? "visible" : "none");
      m.setLayoutProperty("depth-layer", "visibility", depth ? "visible" : "none");
    };
    syncRef.current = sync;
    sync();
  }, [spots, selectedId, pending, seamarks, depth, me, route]);

  useEffect(() => {
    if (fit) map.current?.fitBounds(fitBox(fit) as [number, number, number, number], { padding: FIT_PADDING, duration: 800 });
  }, [fit]);
  useEffect(() => {
    if (follow && me) map.current?.easeTo({ center: [me.lng, me.lat], duration: 600 });
  // Only on a new position: switching follow on must not cut the "fit both points" animation short.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  useEffect(() => {
    if (focus) map.current?.flyTo({ center: [focus.lng, focus.lat], zoom: 13, duration: 800 });
  }, [focus]);

  return (
    <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, direction: "ltr" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
    </View>
  );
}
