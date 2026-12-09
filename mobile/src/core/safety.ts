// Go / no-go guidance per craft. Deliberately conservative: it is advice, not a guarantee,
// and the angler must still check the official marine forecast before going out.
import type { Row } from "./conditions";
import { tt } from "../i18n";

export type Craft = "shore" | "boat" | "yacht" | "jetski" | "kayak";

export const CRAFT_NAME: Record<Craft, string> = {
  shore: tt("من الشاطئ"),
  boat: tt("قارب"),
  yacht: tt("يخت"),
  jetski: tt("جتسكي"),
  kayak: tt("كاياك"),
};

export type Level = "go" | "caution" | "nogo";

type Limits = { wind: [number, number]; gust: [number, number]; wave: [number, number] };

/** [caution from, no-go from] — wind and gusts in km/h, waves in metres. */
export const LIMITS: Record<Craft, Limits> = {
  shore: { wind: [30, 45], gust: [45, 60], wave: [1.2, 1.8] }, // rocks and breakwaters get dangerous in big swell
  boat: { wind: [25, 35], gust: [35, 45], wave: [0.9, 1.5] }, // small open boat (under ~8 m)
  yacht: { wind: [37, 63], gust: [50, 75], wave: [1.5, 2.5] }, // larger vessel: caution from 20 kn (small-craft advisory), no-go from 34 kn (gale)
  jetski: { wind: [20, 28], gust: [28, 38], wave: [0.5, 0.9] },
  kayak: { wind: [12, 18], gust: [18, 25], wave: [0.3, 0.5] },
};

export type Verdict = { level: Level; reasons: string[] };

const rank: Record<Level, number> = { go: 0, caution: 1, nogo: 2 };
const worse = (a: Level, b: Level): Level => (rank[a] >= rank[b] ? a : b);

function grade(v: number | null, [c, n]: [number, number]): Level {
  if (v == null) return "go";
  return v >= n ? "nogo" : v >= c ? "caution" : "go";
}

export function verdict(r: Row, craft: Craft, isNight = false): Verdict {
  const L = LIMITS[craft];
  const reasons: string[] = [];
  let level: Level = "go";
  const w = grade(r.wind, L.wind), g = grade(r.gust, L.gust), v = grade(r.wave, L.wave);
  if (w !== "go") reasons.push(tt("ريح {0} كم/س", Math.round(r.wind!)));
  if (g !== "go") reasons.push(tt("هبات {0} كم/س", Math.round(r.gust!)));
  if (v !== "go") reasons.push(tt("موج {0} م", r.wave!.toFixed(1)));
  level = worse(worse(w, g), v);
  if (isNight && (craft === "kayak" || craft === "jetski")) {
    level = worse(level, "caution");
    reasons.push(tt("ليل: الرؤية ضعيفة ويصعب أن يراك الآخرون"));
  }
  if (r.wind == null && r.wave == null) reasons.push(tt("بيانات الريح والموج غير متوفرة"));
  return { level, reasons };
}

/** From the current hour on: until when it stays at this level or better. */
export function safeUntil(rows: Row[], from: number, craft: Craft, nightAt: (t: Date) => boolean): Date | null {
  const now = verdict(rows[from], craft, nightAt(rows[from].t)).level;
  if (now === "nogo") return null;
  for (let i = from + 1; i < Math.min(rows.length, from + 18); i++) {
    if (rank[verdict(rows[i], craft, nightAt(rows[i].t)).level] > rank[now]) return rows[i].t;
  }
  return null; // no worsening in the next ~18 h
}

export const LEVEL_TEXT: Record<Level, string> = {
  go: tt("الظروف مناسبة"),
  caution: tt("بحذر"),
  nogo: tt("لا ينصح بالخروج"),
};
