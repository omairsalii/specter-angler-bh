import { useEffect, useRef } from "react";
import { StyleSheet } from "react-native";
import { Camera, GeoJSONSource, Layer, Map, RasterSource, type CameraRef } from "@maplibre/maplibre-react-native";
import {
  BASE_STYLE, GULF_START, PENDING_CIRCLE_PAINT, SEAMARK_TILES, SPOT_CIRCLE_PAINT,
  pendingGeoJSON, spotsGeoJSON, type SpotMapProps,
} from "./mapConfig";

export default function SpotMap({ spots, selectedId, pending, seamarks, focus, onPressMap, onPressSpot }: SpotMapProps) {
  const cam = useRef<CameraRef>(null);
  useEffect(() => {
    if (focus) cam.current?.flyTo({ center: [focus.lng, focus.lat], zoom: 13, duration: 800 });
  }, [focus]);

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={BASE_STYLE}
      compass
      compassPosition={{ top: 60, left: 12 }}
      scaleBar
      scaleBarPosition={{ top: 16, left: 60 }}
      attribution
      attributionPosition={{ top: 110, left: 8 }}
      logoPosition={{ top: 140, left: 8 }}
      onPress={(e) => {
        const [lng, lat] = e.nativeEvent.lngLat;
        onPressMap({ lat, lng });
      }}
    >
      <Camera ref={cam} initialViewState={{ center: GULF_START.center, zoom: GULF_START.zoom }} />
      {seamarks && (
        <RasterSource id="seamarks" tiles={SEAMARK_TILES} tileSize={256} maxzoom={18}>
          <Layer id="seamarks-layer" type="raster" paint={{ "raster-opacity": 1 }} />
        </RasterSource>
      )}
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
    </Map>
  );
}
