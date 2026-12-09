import g_en from "./guide/en.json";
// Guide content (fish, lures, gear, terms) per language, keyed by the Arabic source text.
export const GUIDE_DICTS: Partial<Record<string, Record<string, string>>> = { en: g_en };
