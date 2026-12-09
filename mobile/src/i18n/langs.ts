// Languages the app speaks. Arabic is the source; the others are dictionaries keyed by the Arabic.
export const LANGS = [
  { id: "ar", name: "العربية", rtl: true, locale: "ar-BH-u-nu-latn" },
  { id: "en", name: "English", rtl: false, locale: "en-GB" },
  { id: "es", name: "Español", rtl: false, locale: "es" },
  { id: "pt", name: "Português", rtl: false, locale: "pt-BR" },
  { id: "fr", name: "Français", rtl: false, locale: "fr" },
  { id: "ur", name: "اردو", rtl: true, locale: "ur-PK-u-nu-latn" },
  { id: "hi", name: "हिन्दी", rtl: false, locale: "hi-IN-u-nu-latn" },
  { id: "ml", name: "മലയാളം", rtl: false, locale: "ml-IN-u-nu-latn" },
  { id: "fil", name: "Filipino", rtl: false, locale: "fil" },
  { id: "id", name: "Bahasa Indonesia", rtl: false, locale: "id" },
  { id: "ms", name: "Bahasa Melayu", rtl: false, locale: "ms" },
  { id: "ja", name: "日本語", rtl: false, locale: "ja" },
  { id: "ko", name: "한국어", rtl: false, locale: "ko" },
  { id: "tr", name: "Türkçe", rtl: false, locale: "tr" },
  { id: "ru", name: "Русский", rtl: false, locale: "ru" },
  { id: "de", name: "Deutsch", rtl: false, locale: "de" },
  { id: "th", name: "ไทย", rtl: false, locale: "th-TH-u-nu-latn" },
  { id: "vi", name: "Tiếng Việt", rtl: false, locale: "vi" },
  { id: "fa", name: "فارسی", rtl: true, locale: "fa-IR-u-nu-latn" },
] as const;

export type Lang = (typeof LANGS)[number]["id"];
export const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);

/** The phone's language if we have it, else English (Arabic phones get Arabic). */
export function fromLocale(loc: string): Lang {
  const l = loc.toLowerCase();
  if (l.startsWith("tl")) return "fil";
  const hit = LANGS.find((x) => l === x.id || l.startsWith(x.id + "-") || l.startsWith(x.id + "_"));
  return hit ? hit.id : "en";
}
