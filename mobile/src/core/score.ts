// Fishing score 0–100 per hour, ported 1:1 from the web app (factorsAt / bestWindow).
import { clamp } from "./geo";
import { moonName, moonPhase, sunTimes } from "./astro";
import { SOLUNAR_NAME, solunarAt, type SolunarPeriod } from "./solunar";
import type { Row } from "./conditions";
import { tt } from "../i18n";

export type Factors = { tide: number; light: number; wind: number; wave: number; press: number; moon: number; sst: number };
export type Why = ["+" | "-", string];
export type Scored = {
  score: number;
  f: Factors;
  why: Why[];
  row: Row;
  moon: number;
  tideState: string;
  lightK: "low" | "night" | "cloudy" | "day";
  p3: number | null;
  solunar: SolunarPeriod | null;
};

export const WEIGHTS: Factors = { tide: 0.28, light: 0.22, wind: 0.12, wave: 0.1, press: 0.1, moon: 0.08, sst: 0.1 };

export function factorsAt(rows: Row[], i: number, lat: number, lng: number): Scored {
  const r = rows[i];
  const why: Why[] = [];
  const f = {} as Factors;

  // Tide movement
  let tideState = tt("غير متوفرة حاليا");
  const prev = rows[i - 1], next = rows[i + 1];
  if (r.sl != null && prev?.sl != null && next?.sl != null) {
    const rate = (next.sl - prev.sl) / 2; // m per hour
    const mag = clamp(Math.abs(rate) / 0.22, 0, 1);
    f.tide = clamp(0.25 + 0.75 * mag + (rate > 0.03 ? 0.08 : 0), 0, 1);
    tideState = Math.abs(rate) < 0.03 ? tt("ركود (ذروة مد أو جزر)") : rate > 0 ? tt("مد (الماء يرتفع)") : tt("جزر (الماء ينخفض)");
    if (mag > 0.6) why.push(["+", tt("الماء يتحرك بقوة: ") + tideState]);
    else if (Math.abs(rate) < 0.03) why.push(["-", tt("ركود الماء: السمك أقل نشاطا")]);
  } else f.tide = 0.5;

  // Light
  const noon = new Date(r.t);
  noon.setHours(12, 0, 0, 0);
  const st = sunTimes(noon, lat, lng);
  const hr = (+r.t - +st.sunrise) / 36e5, hs = (+r.t - +st.sunset) / 36e5;
  let lightK: Scored["lightK"];
  if ((hr >= -1 && hr <= 1.5) || (hs >= -1.5 && hs <= 1)) {
    f.light = 1;
    lightK = "low";
    why.push(["+", hr >= -1 && hr <= 1.5 ? tt("وقت الفجر: أقوى وقت للطعم الصناعي") : tt("وقت الغروب: المفترس يقترب من الشاطئ")]);
  } else if (r.t < st.sunrise || r.t > st.sunset) {
    f.light = 0.55;
    lightK = "night";
  } else {
    const c = r.cloud ?? 0;
    f.light = 0.3 + (0.4 * c) / 100;
    lightK = c > 60 ? "cloudy" : "day";
    if (c > 60) why.push(["+", tt("غيوم تخفف الضوء")]);
  }

  // Wind
  const w = r.wind ?? 10, g = r.gust ?? w;
  f.wind = g > 45 ? 0.1 : w < 5 ? 0.6 : w <= 20 ? 1 : w <= 30 ? 0.6 : 0.2;
  if (w > 30 || g > 45) why.push(["-", tt("ريح قوية: الرمي صعب والبحر مضطرب")]);

  // Waves
  const wv = r.wave;
  f.wave = wv == null ? 0.6 : wv < 0.1 ? 0.55 : wv <= 0.9 ? 1 : wv <= 1.5 ? 0.6 : 0.2;
  if (wv != null && wv < 0.1) why.push(["-", tt("بحر زجاجي هادئ جدا: السمك حذر")]);
  if (wv != null && wv > 1.5) why.push(["-", tt("موج عال: خطر على الصخور")]);

  // Pressure trend (3 h)
  const r3 = rows[i - 3];
  const p3 = r3 && r.p != null && r3.p != null ? r.p - r3.p : null;
  const d = p3 ?? 0;
  f.press = d <= -0.5 && d >= -2.5 ? 1 : d < -2.5 ? 0.5 : d > 1 ? 0.4 : 0.65;
  if (d <= -0.5 && d >= -2.5) why.push(["+", tt("الضغط ينخفض تدريجيا: نشاط أعلى")]);
  if (d > 1) why.push(["-", tt("الضغط يرتفع بسرعة")]);

  // Moon
  const mp = moonPhase(r.t);
  f.moon = 0.5 + 0.5 * Math.abs(Math.cos(2 * Math.PI * mp));
  if (f.moon > 0.9) why.push(["+", moonName(mp) + tt(": تيارات مد أقوى")]);

  // Sea temperature
  const s = r.sst;
  f.sst = s == null ? 0.7 : s >= 22 && s <= 30 ? 1 : (s >= 18 && s < 22) || (s > 30 && s <= 33) ? 0.7 : 0.4;
  if (s != null && s > 33) why.push(["-", tt("الماء حار جدا: صد في الفجر والليل")]);
  if (s != null && s < 18) why.push(["-", tt("الماء بارد: سحب أبطأ")]);

  let total = 0;
  for (const k of Object.keys(WEIGHTS) as (keyof Factors)[]) total += WEIGHTS[k] * f[k];

  // Solunar bonus
  const sp = solunarAt(+r.t + 30 * 6e4, lat || 26.2, lng || 50.6);
  if (sp) {
    total = Math.min(1, total + (sp.major ? 0.05 : 0.025));
    why.push(["+", (sp.major ? tt("فترة سولونار كبرى (") : tt("فترة سولونار صغرى (")) + SOLUNAR_NAME[sp.type] + ")"]);
  }

  return { score: Math.round(total * 100), f, why, row: r, moon: mp, tideState, lightK, p3, solunar: sp };
}

export function scoreAll(rows: Row[], lat: number, lng: number): Scored[] {
  return rows.map((_, i) => factorsAt(rows, i, lat, lng));
}

/** Best two-hour window of a given day (default: today). */
export function bestWindow(scored: Scored[], day: Date = new Date()): Scored | null {
  const key = day.toDateString();
  let best: { s: number; i: number } | null = null;
  for (let i = 0; i < scored.length; i++) {
    if (scored[i].row.t.toDateString() !== key) continue;
    const s = scored[i].score + (scored[i + 1]?.score ?? 0);
    if (!best || s > best.s) best = { s, i };
  }
  return best ? scored[best.i] : null;
}

/** Same thresholds as the web app: green ≥ 70, yellow ≥ 50, red below. */
export const scoreHex = (s: number) => (s >= 70 ? "#5fd39a" : s >= 50 ? "#f0b44c" : "#e5675a");
export const scoreLabel = (s: number) => (s >= 70 ? tt("وقت ممتاز") : s >= 50 ? tt("وقت متوسط") : tt("وقت ضعيف"));
