// Hourly conditions: weather + sea from our "conditions" proxy (Supabase Edge Function),
// with the harmonic tide where we have one. If the proxy is not deployed yet, we call
// Open-Meteo directly with the same logic (development only: the free tier is non-commercial).
import { kmBetween, type LatLng } from "./geo";
import { ensureTideFor, tideModelFor } from "./tide";

export type Row = {
  t: Date;
  air: number | null;
  p: number | null;
  cloud: number | null;
  wind: number | null;
  wdir: number | null;
  gust: number | null;
  wave: number | null;
  sst: number | null;
  sl: number | null;
  cur: number | null;
  tideKm?: number;
  tideSrc?: "harm" | "model";
  tideOff?: number;
};

const MARINE_VARS = ["wave_height", "sea_surface_temperature", "sea_level_height_msl", "ocean_current_velocity"] as const;
type MarineVar = (typeof MARINE_VARS)[number];

/** What the proxy returns (and what the direct path builds). */
export type RawConditions = {
  utc_offset_seconds: number;
  hourly: { time: string[]; [k: string]: (number | null)[] | string[] };
  marine: Partial<Record<MarineVar, { time: string[]; values: (number | null)[]; km: number }>>;
};

export type ConditionsSource = { proxyUrl?: string; apiKey?: string };

async function getJson<T>(url: string, headers?: Record<string, string>): Promise<T | null> {
  try {
    const r = await fetch(url, { headers });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

async function viaProxy(p: LatLng, days: number, src: Required<ConditionsSource>): Promise<RawConditions | null> {
  const url = `${src.proxyUrl}?lat=${p.lat.toFixed(4)}&lng=${p.lng.toFixed(4)}&days=${days}`;
  const raw = await getJson<RawConditions>(url, { apikey: src.apiKey });
  return raw?.hourly?.time ? raw : null;
}

// ---- direct path (dev fallback), same rules as the proxy ----
const BAHRAIN_SEA: [number, number][] = [
  [26.3, 50.8], [26.12, 50.76], [25.92, 50.7], [25.75, 50.55], [26.05, 50.35], [26.35, 50.45], [26.25, 50.62],
];
function seaCandidates(p: LatLng): [number, number][] {
  const ring = [0, 60, 120, 180, 240, 300].map((deg): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [p.lat + 0.12 * Math.cos(a), p.lng + 0.12 * Math.sin(a)];
  });
  return [...BAHRAIN_SEA, ...ring]
    .sort((a, b) => kmBetween(p, { lat: a[0], lng: a[1] }) - kmBetween(p, { lat: b[0], lng: b[1] }))
    .slice(0, 4);
}

type OM = { utc_offset_seconds?: number; hourly?: RawConditions["hourly"] };

async function direct(p: LatLng, days: number): Promise<RawConditions | null> {
  const cands: [number, number][] = [[p.lat, p.lng], ...seaCandidates(p)];
  const [wr, ...mrs] = await Promise.all([
    getJson<OM>(
      `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}` +
        `&hourly=temperature_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
        `&timezone=auto&forecast_days=${days}`,
    ),
    ...cands.map((c) =>
      getJson<OM>(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${c[0]}&longitude=${c[1]}` +
          `&hourly=${MARINE_VARS.join(",")}&timezone=auto&forecast_days=${days}`,
      ),
    ),
  ]);
  if (!wr?.hourly?.time) return null;
  const marine: RawConditions["marine"] = {};
  for (const k of MARINE_VARS) {
    for (let i = 0; i < mrs.length; i++) {
      const h = mrs[i]?.hourly;
      if ((h?.[k] as (number | null)[] | undefined)?.some((v) => v != null)) {
        marine[k] = { time: h!.time, values: h![k] as (number | null)[], km: kmBetween(p, { lat: cands[i][0], lng: cands[i][1] }) };
        break;
      }
    }
  }
  return { utc_offset_seconds: wr.utc_offset_seconds ?? 0, hourly: wr.hourly, marine };
}

/** Turn the raw payload into hourly rows. Pure: tested without the network. */
export function toRows(raw: RawConditions): Row[] {
  const H = raw.hourly, off = raw.utc_offset_seconds;
  const idx: Partial<Record<MarineVar, Map<string, number>>> = {};
  for (const k of MARINE_VARS) {
    const m = raw.marine[k];
    if (m) idx[k] = new Map(m.time.map((t, j) => [t, j]));
  }
  const mv = (k: MarineVar, time: string) => {
    const m = raw.marine[k], j = idx[k]?.get(time);
    return m && j != null ? (m.values[j] ?? null) : null;
  };
  const hv = (k: string, i: number) => ((H[k] as (number | null)[] | undefined)?.[i] ?? null);
  return H.time.map((time, i) => ({
    t: new Date(Date.parse(time + "Z") - off * 1000),
    air: hv("temperature_2m", i), p: hv("pressure_msl", i), cloud: hv("cloud_cover", i),
    wind: hv("wind_speed_10m", i), wdir: hv("wind_direction_10m", i), gust: hv("wind_gusts_10m", i),
    wave: mv("wave_height", time), sst: mv("sea_surface_temperature", time),
    sl: mv("sea_level_height_msl", time), cur: mv("ocean_current_velocity", time),
    tideKm: raw.marine.sea_level_height_msl?.km, tideSrc: "model",
  }));
}

export async function fetchConditions(
  p: LatLng,
  opts: { tideOffsetMin?: number; days?: number; source?: ConditionsSource } = {},
): Promise<Row[]> {
  const days = opts.days ?? 3;
  const src = opts.source;
  const raw =
    (src?.proxyUrl && src.apiKey ? await viaProxy(p, days, { proxyUrl: src.proxyUrl, apiKey: src.apiKey }) : null) ??
    (await direct(p, days));
  if (!raw) throw new Error("no weather");
  const rows = toRows(raw);

  // Where we have harmonics (Mina Salman gauge, or the FES2022 grid elsewhere in the Gulf),
  // replace the coarse ocean-model sea level with a proper tide prediction.
  await ensureTideFor(p);
  const model = tideModelFor(p);
  if (model) {
    const offMin = opts.tideOffsetMin ?? 0;
    for (const r of rows) {
      r.sl = model.level(r.t, offMin);
      r.tideSrc = "harm";
      r.tideOff = offMin;
      r.tideKm = model.km;
    }
  }
  return rows;
}
