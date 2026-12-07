// Edge Function "conditions": the app's only door to weather and sea data.
// - Keeps the Open-Meteo commercial key on the server (set secret OPEN_METEO_KEY at launch).
// - Caches each ~5 km cell for an hour, so many anglers in one area cost one upstream call.
// - Returns weather hourly + the nearest marine point that actually has sea data, per variable.
// Single file on purpose: it can be pasted into the Supabase dashboard editor.
import { createClient } from "npm:@supabase/supabase-js@2";

const MARINE_VARS = ["wave_height", "sea_surface_temperature", "sea_level_height_msl", "ocean_current_velocity"];
const WEATHER_VARS = "temperature_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m";
const CELL = 0.05; // degrees ≈ 5 km
const TTL_MIN = 60;

const KEY = Deno.env.get("OPEN_METEO_KEY") ?? "";
const WX = KEY ? "https://customer-api.open-meteo.com/v1/forecast" : "https://api.open-meteo.com/v1/forecast";
const MAR = KEY ? "https://customer-marine-api.open-meteo.com/v1/marine" : "https://marine-api.open-meteo.com/v1/marine";
const withKey = (u: string) => (KEY ? `${u}&apikey=${KEY}` : u);

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", ...extra } });

function km(a: [number, number], b: [number, number]) {
  const d = Math.PI / 180, dLa = (b[0] - a[0]) * d, dLo = (b[1] - a[1]) * d;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * d) * Math.cos(b[0] * d) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// A coastal cell often has no sea data, so we also ask nearby water points.
const BAHRAIN_SEA: [number, number][] = [
  [26.3, 50.8], [26.12, 50.76], [25.92, 50.7], [25.75, 50.55], [26.05, 50.35], [26.35, 50.45], [26.25, 50.62],
];
function seaCandidates(p: [number, number]): [number, number][] {
  const ring = [0, 60, 120, 180, 240, 300].map((deg): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [p[0] + 0.12 * Math.cos(a), p[1] + 0.12 * Math.sin(a)];
  });
  return [...BAHRAIN_SEA, ...ring].sort((a, b) => km(p, a) - km(p, b)).slice(0, 4);
}

async function getJson(url: string) {
  try {
    const r = await fetch(withKey(url));
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

async function upstream(lat: number, lng: number, days: number) {
  const p: [number, number] = [lat, lng];
  const cands: [number, number][] = [p, ...seaCandidates(p)];
  const [wr, ...mrs] = await Promise.all([
    getJson(`${WX}?latitude=${lat}&longitude=${lng}&hourly=${WEATHER_VARS}&timezone=auto&forecast_days=${days}`),
    ...cands.map((c) =>
      getJson(`${MAR}?latitude=${c[0]}&longitude=${c[1]}&hourly=${MARINE_VARS.join(",")}&timezone=auto&forecast_days=${days}`),
    ),
  ]);
  if (!wr?.hourly?.time) return null;
  const marine: Record<string, { time: string[]; values: (number | null)[]; km: number }> = {};
  for (const k of MARINE_VARS) {
    for (let i = 0; i < mrs.length; i++) {
      const h = mrs[i]?.hourly;
      if (h?.[k]?.some((v: number | null) => v != null)) {
        marine[k] = { time: h.time, values: h[k], km: Math.round(km(p, cands[i]) * 10) / 10 };
        break;
      }
    }
  }
  return { utc_offset_seconds: wr.utc_offset_seconds ?? 0, hourly: wr.hourly, marine };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  const days = Math.min(7, Math.max(1, Number(u.searchParams.get("days") ?? 3) || 3));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return json({ error: "bad coordinates" }, 400);
  }
  // Snap to the cell centre: same cell → same cache row and the same upstream request.
  const cLat = Math.round(lat / CELL) * CELL, cLng = Math.round(lng / CELL) * CELL;
  const key = `${days}:${cLat.toFixed(2)}:${cLng.toFixed(2)}`;

  const { data: hit } = await db.from("weather_cache").select("payload, fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < TTL_MIN * 6e4) {
    return json(hit.payload, 200, { "X-Cache": "hit", "Cache-Control": "public, max-age=600" });
  }

  const fresh = await upstream(cLat, cLng, days);
  if (!fresh) {
    // Upstream down: a stale answer is better than none for an angler on the shore.
    if (hit) return json(hit.payload, 200, { "X-Cache": "stale" });
    return json({ error: "weather unavailable" }, 502);
  }
  await db.from("weather_cache").upsert({ key, payload: fresh, fetched_at: new Date().toISOString() });
  if (Math.random() < 0.01) await db.rpc("prune_weather_cache");
  return json(fresh, 200, { "X-Cache": "miss", "Cache-Control": "public, max-age=600" });
});
