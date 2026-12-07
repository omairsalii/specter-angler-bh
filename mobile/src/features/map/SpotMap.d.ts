// Platform files: SpotMap.native.tsx (MapLibre Native) and SpotMap.web.tsx (maplibre-gl).
import type { ForwardRefExoticComponent, RefAttributes } from "react";
import type { SpotMapHandle, SpotMapProps } from "./mapConfig";
declare const SpotMap: ForwardRefExoticComponent<SpotMapProps & RefAttributes<SpotMapHandle>>;
export default SpotMap;
