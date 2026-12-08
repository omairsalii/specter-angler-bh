// What the angler's own log says: which lure, colour, tide, time of day and moon catch for him.
import type { Trip } from "../lib/local";

export type Insight = { label: string; best: string; rate: number; trips: number };

const slot = (t: number) => {
  const h = new Date(t).getHours();
  return h < 5 ? "الليل" : h < 8 ? "الفجر" : h < 11 ? "الصباح" : h < 15 ? "الظهر" : h < 18 ? "العصر" : h < 20 ? "المغرب" : "الليل";
};
const tideWord = (s?: string) => (s ? s.split(" (")[0].split(":")[0].trim() : undefined);

/** For each factor, the value with the best catch rate (at least 2 trips). Trips with no catch count too. */
export function insights(trips: Trip[]): Insight[] {
  const factors: [string, (t: Trip) => string | undefined][] = [
    ["الطعم", (t) => t.lure],
    ["اللون", (t) => t.color],
    ["المد", (t) => tideWord(t.conditions?.tideState)],
    ["وقت اليوم", (t) => slot(t.at)],
    ["القمر", (t) => t.conditions?.moon],
  ];
  const out: Insight[] = [];
  for (const [label, key] of factors) {
    const m = new Map<string, { n: number; hit: number }>();
    for (const t of trips) {
      const k = key(t);
      if (!k) continue;
      const v = m.get(k) ?? { n: 0, hit: 0 };
      v.n++;
      if (t.fish) v.hit++;
      m.set(k, v);
    }
    const best = [...m.entries()].filter(([, v]) => v.n >= 2).sort((a, b) => b[1].hit / b[1].n - a[1].hit / a[1].n || b[1].n - a[1].n)[0];
    if (best && best[1].hit > 0) out.push({ label, best: best[0], rate: Math.round((100 * best[1].hit) / best[1].n), trips: best[1].n });
  }
  return out;
}
