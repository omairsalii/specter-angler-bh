// Field guide carried over from the first app: Gulf fish, lures, gear and terms.
import data from "../data/guide/guide.json";
import { IS_AR, LANG, tt } from "../i18n";
import { GUIDE_DICTS } from "../i18n/guideDicts";

export type Photo = { file: string; by: string; lic: string; note?: string };
export type Fish = { id: string; ar: string; en: string; sci: string; tags: string[]; seas: string[]; look: string; where: string; lure: string; warn: string; svg: string; photo: Photo | null };
export type Lure = { id: string; name: string; desc: string; video: string; tip: string | null; svg: string | null; photo: Photo | null };
export type Setup = { id: string; name: string; for: string; rod: string; reel: string; braid: string; leader: string; lures: string; eg: string };
export type Accessory = { g: string; items: { n: string; w: string; q?: string }[] };

type GuideData = {
  fish: Fish[];
  lures: Lure[];
  gear: { basics: { t: string; b: string[] }[]; setups: Setup[]; reelSizes: string[][]; accessories: Accessory[]; checklist: string[] };
  terms: { t: string; d: string }[];
};

// The guide text is written in Arabic; other languages come from a dictionary keyed by the Arabic.
const GD = (IS_AR ? {} : GUIDE_DICTS[LANG] ?? GUIDE_DICTS.en ?? {}) as Record<string, string>;
// Text added later (the world's seas) may reach English before the other languages: show English, not Arabic.
const EN = (IS_AR ? {} : GUIDE_DICTS.en ?? {}) as Record<string, string>;
const KEEP = new Set(["id", "en", "sci", "svg", "file", "by", "video", "tags", "seas"]);
const tr = (x: unknown, key = ""): unknown => {
  if (typeof x === "string") {
    if (key === "svg") return x.replace(/>([^<]+)</g, (m, s: string) => ">" + (GD[s] ?? s) + "<");
    return KEEP.has(key) ? x : GD[x] ?? EN[x] ?? x;
  }
  if (Array.isArray(x)) return x.map((v) => tr(v, key));
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tr(v, k)]));
  return x;
};
const SRC = data as unknown as GuideData;
/** The guide in the app's language. */
export const GUIDE = (IS_AR ? SRC : tr(SRC)) as GuideData;
/** True when this Arabic guide text has a translation (or the app is in Arabic). */
export const hasGuideText = (ar: string) => IS_AR || ar in GD || ar in EN;
/** A glossary term by its Arabic name, in the app's language. */
export const termByAr = (ar: string) => {
  const i = SRC.terms.findIndex((x) => x.t === ar);
  return i < 0 ? undefined : GUIDE.terms[i];
};

export const commonsImg = (file: string, w: number) =>
  "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) + "?width=" + w;
export const commonsPage = (file: string) => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_"));
export const youtube = (q: string) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);

export const isDanger = (f: Fish) => f.tags.includes("danger");

/** Split "<b>bold</b> rest" into runs for rendering. */
export function runs(s: string): { t: string; b: boolean }[] {
  const out: { t: string; b: boolean }[] = [];
  const re = /<b>(.*?)<\/b>/g;
  let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > i) out.push({ t: s.slice(i, m.index), b: false });
    out.push({ t: m[1], b: true });
    i = m.index + m[0].length;
  }
  if (i < s.length) out.push({ t: s.slice(i), b: false });
  return out.map((r) => ({ ...r, t: r.t.replace(/<[^>]+>/g, "") }));
}

/** First aid for venomous stings (general awareness, not medical advice). */
export const FIRST_AID = [
  tt("اخرج من الماء فورا واطلب المساعدة."),
  tt("اغمر مكان اللسعة في ماء ساخن بقدر ما تتحمل دون أن يحرقك (نحو 45 درجة) لمدة 30 إلى 90 دقيقة، فالحرارة تضعف كثيرا من سموم الأشواك."),
  tt("لا تجرح المكان ولا تمصه، ولا تربطه برباط ضاغط."),
  tt("اذهب إلى الطوارئ، خصوصا مع لسعة السمكة الحجرية أو الراي، أو إن بقي جزء من الشوكة في الجرح."),
];
