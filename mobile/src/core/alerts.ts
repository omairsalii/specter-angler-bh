// Excellent fishing windows in the coming days, and when to tell the angler about them.
import type { Scored } from "./score";
import { verdict, type Craft } from "./safety";

export type Window = { start: Date; end: Date; peak: number; tide: string };

/** Runs of hours scoring at least `min` that the sea also allows for this craft. */
export function excellentWindows(scored: Scored[], craft: Craft, min = 70, now = Date.now()): Window[] {
  const out: Window[] = [];
  let cur: Window | null = null;
  for (const s of scored) {
    const t = +s.row.t;
    const ok = t > now && s.score >= min && verdict(s.row, craft, s.lightK === "night").level !== "nogo";
    if (ok) {
      if (cur && t - +cur.end <= 0) {
        cur.end = new Date(t + 36e5);
        if (s.score > cur.peak) cur.peak = s.score;
      } else {
        cur = { start: s.row.t, end: new Date(t + 36e5), peak: s.score, tide: s.tideState.split(" (")[0] };
        out.push(cur);
      }
    } else cur = null;
  }
  return out;
}

/**
 * When to ring for a window: `leadH` hours before it starts, but never during the
 * quiet hours (23:00 to 05:00); then the evening before at 21:00. Null when it is too late.
 */
export function alertTime(w: Window, leadH: number, now = Date.now()): Date | null {
  const at = new Date(+w.start - leadH * 36e5);
  const h = at.getHours();
  if (h >= 23 || h < 5) {
    at.setHours(21, 0, 0, 0);
    if (h < 5) at.setDate(at.getDate() - 1);
  }
  return +at > now + 5 * 60e3 ? at : null;
}

/** The first few windows worth a notification, at most one per day. */
export function pickAlerts(ws: Window[], leadH: number, max = 6, now = Date.now()): { w: Window; at: Date }[] {
  const days = new Set<string>();
  const out: { w: Window; at: Date }[] = [];
  for (const w of [...ws].sort((a, b) => +a.start - +b.start)) {
    const day = w.start.toDateString();
    if (days.has(day)) continue;
    const at = alertTime(w, leadH, now);
    if (!at) continue;
    days.add(day);
    out.push({ w, at });
    if (out.length >= max) break;
  }
  return out;
}
