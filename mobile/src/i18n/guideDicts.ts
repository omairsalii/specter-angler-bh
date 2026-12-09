import g_en from "./guide/en.json";
import g_es from "./guide/es.json";
import g_pt from "./guide/pt.json";
import g_fr from "./guide/fr.json";
import g_de from "./guide/de.json";
import g_tr from "./guide/tr.json";
import g_ru from "./guide/ru.json";
import g_id from "./guide/id.json";
import g_ms from "./guide/ms.json";
import g_fil from "./guide/fil.json";
import g_vi from "./guide/vi.json";
import g_ja from "./guide/ja.json";
import g_ko from "./guide/ko.json";
import g_th from "./guide/th.json";
import g_hi from "./guide/hi.json";
import g_ur from "./guide/ur.json";
// Guide content (fish, lures, gear, terms) per language, keyed by the Arabic source text.
export const GUIDE_DICTS: Partial<Record<string, Record<string, string>>> = { ur: g_ur, hi: g_hi, th: g_th, ko: g_ko, ja: g_ja, vi: g_vi, fil: g_fil, ms: g_ms, id: g_id, ru: g_ru, tr: g_tr, de: g_de, fr: g_fr, pt: g_pt, es: g_es, en: g_en };
