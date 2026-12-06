// Hourly conditions from Open-Meteo (weather + marine), with the harmonic tide where we have one.
import { kmBetween, type LatLng } from "./geo";
import { stationFor, tideLevel, distanceToStation } from "./tide";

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

/** Offshore fallbacks: a coastal grid cell often has no sea data, so we also ask nearby water points. */
const BAHRAIN_SEA: [number, number][] = [
  [26.3, 50.8], [26.12, 50.76], [25.92, 50.7], [25.75, 50.55], [26.05, 50.35], [26.35, 50.45], [26.25, 50.62],
];
function seaCandidates(p: LatLng): [number, number][] {
  const ring: [number, number][] = [0, 60, 120, 180, 240, 300].map((deg) => {
    const r = 0.12, a = (deg * Math.PI) / 180;
    return [p.lat + r * Math.cos(a), p.lng + r * Math.sin(a)];
  });
  return [...BAHRAIN_SEA, ...ring]
    .sort((a, b) => kmBetween(p, { lat: a[0], lng: a[1] }) - kmBetween(p, { lat: b[0], lng: b[1] }))
    .slice(0, 4);
}

type Hourly = Record<string, (number | null)[]> & { time: string[] };

async function getJson(url: string): Promise<{ hourly?: Hourly; utc_offset_seconds?: number } | null> {
  try {
    const r = await fetch(url);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function fetchConditions(p: LatLng, opts: { tideOffsetMin?: number; days?: number } = {}): Promise<Row[]> {
  const days = opts.days ?? 3;
  const w =
    `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}` +
    `&hourly=temperature_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&timezone=auto&forecast_days=${days}`;
  const m = (la: number, lo: number) =>
    `https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${lo}` +
    `&hourly=${MARINE_VARS.join(",")}&timezone=auto&forecast_days=${days}`;
  const cands: [number, number][] = [[p.lat, p.lng], ...seaCandidates(p)];
  const [wr, ...mrs] = await Promise.all([getJson(w), ...cands.map((c) => getJson(m(c[0], c[1])))]);
  if (!wr?.hourly?.time) throw new Error("no weather");

  const pick: Partial<Record<(typeof MARINE_VARS)[number], Hourly>> = {};
  const srcKm: Partial<Record<(typeof MARINE_VARS)[number], number>> = {};
  for (const k of MARINE_VARS) {
    for (let i = 0; i < mrs.length; i++) {
      const h = mrs[i]?.hourly;
      if (h?.[k]?.some((v) => v != null)) {
        pick[k] = h;
        srcKm[k] = kmBetween(p, { lat: cands[i][0], lng: cands[i][1] });
        break;
      }
    }
  }

  const H = wr.hourly;
  const off = wr.utc_offset_seconds ?? 0;
  const toDate = (s: string) => new Date(Date.parse(s + "Z") - off * 1000);
  const rows: Row[] = H.time.map((time, i) => {
    const mv = (k: (typeof MARINE_VARS)[number]) => {
      const h = pick[k];
      if (!h) return null;
      const j = h.time.indexOf(time);
      return j >= 0 ? (h[k][j] ?? null) : null;
    };
    const hv = (k: string) => H[k]?.[i] ?? null;
    return {
      t: toDate(time),
      air: hv("temperature_2m"), p: hv("pressure_msl"), cloud: hv("cloud_cover"),
      wind: hv("wind_speed_10m"), wdir: hv("wind_direction_10m"), gust: hv("wind_gusts_10m"),
      wave: mv("wave_height"), sst: mv("sea_surface_temperature"),
      sl: mv("sea_level_height_msl"), cur: mv("ocean_current_velocity"),
      tideKm: srcKm.sea_level_height_msl, tideSrc: "model",
    };
  });

  // Where we have tide-gauge harmonics, replace the coarse ocean-model tide.
  const st = stationFor(p);
  if (st) {
    const offMin = opts.tideOffsetMin ?? 0, km = distanceToStation(p, st);
    for (const r of rows) {
      r.sl = tideLevel(r.t, offMin);
      r.tideSrc = "harm";
      r.tideOff = offMin;
      r.tideKm = km;
    }
  }
  return rows;
}
