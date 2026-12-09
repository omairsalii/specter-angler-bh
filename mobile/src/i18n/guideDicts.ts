import g_en from "./guide/en.json";
import g_es from "./guide/es.json";
import g_pt from "./guide/pt.json";
import g_fr from "./guide/fr.json";
import g_de from "./guide/de.json";
import g_tr from "./guide/tr.json";
import g_ru from "./guide/ru.json";
import g_id from "./guide/id.json";
import g_ms from "./guide/ms.json";
// Guide content (fish, lures, gear, terms) per language, keyed by the Arabic source text.
export const GUIDE_DICTS: Partial<Record<string, Record<string, string>>> = { ms: g_ms, id: g_id, ru: g_ru, tr: g_tr, de: g_de, fr: g_fr, pt: g_pt, es: g_es, en: g_en };
