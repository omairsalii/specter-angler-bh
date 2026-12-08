// What the home-screen widget shows, saved by the app each time the forecast loads, so the
// widget can move on hour by hour for two days without the app or the network.
import type { Row } from "./conditions";
import type { Scored } from "./score";
import { verdict, type Craft } from "./safety";

export type Snap = {
  place: string;
  at: number;
  hours: { t: number; s: number; go: 0 | 1 | 2 }[];
  tides: { t: number; high: boolean }[];
};

/** Highs and lows from hourly sea level, refined with a parabola through three hours. */
export function hourlyExtremes(rows: Row[]): { t: number; high: boolean }[] {
  const out: { t: number; high: boolean }[] = [];
  for (let i = 1; i < rows.length - 1; i++) {
    const a = rows[i - 1].sl, b = rows[i].sl, c = rows[i + 1].sl;
    if (a == null || b == null || c == null) continue;
    const high = b > a && b >= c, low = b < a && b <= c;
    if (!high && !low) continue;
    const den = a - 2 * b + c;
    const dx = den ? (0.5 * (a - c)) / den : 0;
    out.push({ t: Math.round(+rows[i].t + Math.max(-0.5, Math.min(0.5, dx)) * 36e5), high });
  }
  return out;
}

export function buildSnap(place: string, rows: Row[], scored: Scored[], craft: Craft, now = Date.now()): Snap {
  const from = now - 36e5, to = now + 50 * 36e5;
  const rank = { go: 0, caution: 1, nogo: 2 } as const;
  return {
    place,
    at: now,
    hours: scored
      .filter((s) => +s.row.t >= from && +s.row.t <= to)
      .map((s) => ({ t: +s.row.t, s: s.score, go: rank[verdict(s.row, craft, s.lightK === "night").level] })),
    tides: hourlyExtremes(rows).filter((x) => x.t >= from && x.t <= to),
  };
}

/** The hour that contains `now`, the best two hours left today, and the next high and low. */
export function readSnap(s: Snap, now = Date.now()) {
  let cur = null as Snap["hours"][number] | null;
  for (const h of s.hours) if (h.t <= now) cur = h;
  if (cur && now - cur.t > 2 * 36e5) cur = null;
  const today = new Date(now).toDateString();
  let best: Snap["hours"][number] | null = null;
  for (const h of s.hours) {
    if (h.t + 36e5 < now || new Date(h.t).toDateString() !== today) continue;
    if (!best || h.s > best.s) best = h;
  }
  const next = s.tides.filter((x) => x.t > now);
  const ahead = cur ? s.hours.filter((h) => h.t >= cur!.t).slice(0, 12) : [];
  return { cur, best, ahead, high: next.find((x) => x.high) ?? null, low: next.find((x) => !x.high) ?? null };
}
