// Field guide carried over from the first app: Gulf fish, lures, gear and terms.
import data from "../data/guide/guide.json";
import { tt } from "../i18n";

export type Photo = { file: string; by: string; lic: string; note?: string };
export type Fish = { id: string; ar: string; en: string; sci: string; tags: string[]; look: string; where: string; lure: string; warn: string; svg: string; photo: Photo | null };
export type Lure = { id: string; name: string; desc: string; video: string; tip: string | null; svg: string | null; photo: Photo | null };
export type Setup = { id: string; name: string; for: string; rod: string; reel: string; braid: string; leader: string; lures: string; eg: string };
export type Accessory = { g: string; items: { n: string; w: string; q?: string }[] };

export const GUIDE = data as unknown as {
  fish: Fish[];
  lures: Lure[];
  gear: { basics: { t: string; b: string[] }[]; setups: Setup[]; reelSizes: string[][]; accessories: Accessory[]; checklist: string[] };
  terms: { t: string; d: string }[];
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
