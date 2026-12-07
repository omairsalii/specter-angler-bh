import { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import { Camera, GeoJSONSource, Layer, Map, RasterSource, type CameraRef } from "@maplibre/maplibre-react-native";
import {
  BASE_STYLE, DEPTH_TILES, GULF_START, ME_CIRCLE_PAINT, PENDING_CIRCLE_PAINT, ROUTE_LINE_PAINT, SEAMARK_TILES, SPOT_CIRCLE_PAINT,
  FIT_PADDING, fitBox, meGeoJSON, pendingGeoJSON, routeGeoJSON, spotsGeoJSON, type SpotMapProps,
} from "./mapConfig";

export default function SpotMap({ spots, selectedId, pending, seamarks, depth, focus, me, route, follow, fit, onPressMap, onPressSpot }: SpotMapProps) {
  const cam = useRef<CameraRef>(null);
  useEffect(() => {
    if (focus) cam.current?.flyTo({ center: [focus.lng, focus.lat], zoom: 13, duration: 800 });
  }, [focus]);
  useEffect(() => {
    if (fit) cam.current?.fitBounds(fitBox(fit), { padding: FIT_PADDING, duration: 800 });
  }, [fit]);
  useEffect(() => {
    if (follow && me) cam.current?.easeTo({ center: [me.lng, me.lat], duration: 600 });
  // Only on a new position: switching follow on must not cut the "fit both points" animation short.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={BASE_STYLE}
      // Under RTL the native SDK mirrors left/right, so we keep everything on the same (start) edge,
      // stacked below the sea-marks pill, and leave the bottom free for the sheet.
      compass
      compassPosition={{ top: 120, left: 12 }}
      scaleBar={false}
      attribution
      attributionPosition={{ top: 180, left: 12 }}
      logoPosition={{ top: 210, left: 12 }}
      onPress={(e) => {
        const [lng, lat] = e.nativeEvent.lngLat;
        onPressMap({ lat, lng });
      }}
    >
      <Camera ref={cam} initialViewState={{ center: GULF_START.center, zoom: GULF_START.zoom }} />
      {depth && (
        <RasterSource id="depth" tiles={DEPTH_TILES} tileSize={256} maxzoom={12}>
          <Layer id="depth-layer" type="raster" paint={{ "raster-opacity": 0.55 }} />
        </RasterSource>
      )}
      {seamarks && (
        <RasterSource id="seamarks" tiles={SEAMARK_TILES} tileSize={256} maxzoom={18}>
          <Layer id="seamarks-layer" type="raster" paint={{ "raster-opacity": 1 }} />
        </RasterSource>
      )}
      <GeoJSONSource id="route" data={routeGeoJSON(route)}>
        <Layer id="route-line" type="line" paint={ROUTE_LINE_PAINT as never} />
      </GeoJSONSource>
      <GeoJSONSource id="pending" data={pendingGeoJSON(pending)}>
        <Layer id="pending-circle" type="circle" paint={PENDING_CIRCLE_PAINT as never} />
      </GeoJSONSource>
      <GeoJSONSource
        id="spots"
        data={spotsGeoJSON(spots, selectedId)}
        onPress={(e) => {
          const id = e.nativeEvent.features?.[0]?.properties?.id;
          if (typeof id === "string") onPressSpot(id);
        }}
      >
        <Layer id="spots-circle" type="circle" paint={SPOT_CIRCLE_PAINT as never} />
        <Layer
          id="spots-label"
          type="symbol"
          layout={{ "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.4], "text-anchor": "top" } as never}
          paint={{ "text-color": "#ffffff", "text-halo-color": "#07141f", "text-halo-width": 1.5 } as never}
        />
      </GeoJSONSource>
      <GeoJSONSource id="me" data={meGeoJSON(me)}>
        <Layer id="me-circle" type="circle" paint={ME_CIRCLE_PAINT as never} />
      </GeoJSONSource>
    </Map>
  );
}
