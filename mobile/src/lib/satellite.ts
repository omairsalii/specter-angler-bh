// Satellite imagery tiles for the map, from whichever provider is set in config.
// Esri World Imagery: plain x/y/z tiles with the API key.
// Google Map Tiles API: one session (valid about two weeks) then plain x/y/z tile URLs. Google's
// terms do not allow storing the tiles, so this layer is online only and never saved for offline.
import { SATELLITE } from "./config";

export type SatSource = { tiles: string[]; tileSize: number; maxzoom: number; logo: "google" | "esri" | null };

let session: { id: string; until: number } | null = null;

export const satelliteReady = () => SATELLITE.provider !== "none";

/** Esri World Imagery (ArcGIS Location Platform, Basemaps privilege): 256 px JPEG tiles. */
const ESRI_CREDIT = "Esri, Maxar, Earthstar Geographics, GIS User Community";

export async function satelliteSource(): Promise<SatSource | null> {
  if (SATELLITE.provider === "esri") {
    return {
      tiles: [`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${SATELLITE.esriKey}`],
      tileSize: 256,
      maxzoom: 19,
      logo: "esri",
    };
  }
  if (SATELLITE.provider !== "google") return null;
  const key = SATELLITE.googleKey;
  if (!session || session.until < Date.now() + 36e5) {
    const r = await fetch(`https://tile.googleapis.com/v1/createSession?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mapType: "satellite", language: "ar", region: "BH" }),
    });
    if (!r.ok) throw new Error(`satellite session ${r.status}`);
    const j = (await r.json()) as { session: string; expiry: string };
    session = { id: j.session, until: Number(j.expiry) * 1000 || Date.now() + 7 * 864e5 };
  }
  return {
    tiles: [`https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${session.id}&key=${key}`],
    tileSize: 256,
    maxzoom: 20,
    logo: "google",
  };
}

/**
 * Sea-floor relief for the depth button outside the Gulf (where our own depth bands stop):
 * Esri World Ocean Base, worldwide, from the same Basemaps key.
 */
export function oceanSource(): SatSource | null {
  if (!SATELLITE.esriKey) return null;
  return {
    tiles: [`https://ibasemaps-api.arcgis.com/arcgis/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}?token=${SATELLITE.esriKey}`],
    tileSize: 256,
    maxzoom: 13,
    logo: "esri",
  };
}

/** The credit line Google asks to show for what is on screen (it changes with the area). */
export async function satelliteCredit(b: [number, number, number, number], zoom: number): Promise<string> {
  if (SATELLITE.provider === "esri") return ESRI_CREDIT;
  if (SATELLITE.provider !== "google" || !session) return "";
  const [west, south, east, north] = b;
  const u = `https://tile.googleapis.com/tile/v1/viewport?session=${session.id}&key=${SATELLITE.googleKey}&zoom=${Math.round(zoom)}&north=${north}&south=${south}&east=${east}&west=${west}`;
  try {
    const r = await fetch(u);
    if (!r.ok) return "";
    return ((await r.json()) as { copyright?: string }).copyright ?? "";
  } catch {
    return "";
  }
}

/** Rough zoom from the visible width (for the credit request). */
export const zoomFromBounds = (b: [number, number, number, number], widthPx = 400) =>
  Math.max(0, Math.min(20, Math.log2((360 * widthPx) / 256 / Math.max(1e-6, Math.abs(b[2] - b[0])))));
