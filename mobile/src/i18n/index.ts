// Arabic is the source language: every Arabic string in the code is wrapped in tt(), and the
// English text comes from en.json keyed by the Arabic. A missing English entry falls back to Arabic.
// The language is fixed when the app starts (like the theme); changing it reloads the app.
import { readLang, saveLang, type Lang } from "./lang";
import { LANGS } from "./langs";
import { DICTS } from "./dicts";

export type { Lang };
export { LANGS };
export const LANG: Lang = readLang();
export const IS_AR = LANG === "ar";
const META = LANGS.find((l) => l.id === LANG) ?? LANGS[0];
export const IS_RTL = META.rtl;
/** For Intl date and number formats (Latin digits throughout). */
export const LOCALE: string = META.locale;

// Missing entries fall back to English, then to the Arabic source.
const EN = DICTS.en as Record<string, string>;
const DICT = (DICTS[LANG as keyof typeof DICTS] ?? {}) as Record<string, string>;

/** tt("جهزت {0} تنبيهات", n): {0}, {1}… are filled in order. */
export function tt(ar: string, ...args: unknown[]): string {
  const s = IS_AR ? ar : DICT[ar] ?? EN[ar] ?? ar;
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i) => (Number(i) < args.length ? String(args[Number(i)]) : m)) : s;
}

export { saveLang };

/** Save the language and restart the app in it (the layout direction flips with it). */
export async function switchLang(l: Lang): Promise<void> {
  if (l === LANG) return;
  saveLang(l);
  const { I18nManager, Platform } = await import("react-native");
  if (Platform.OS === "web") {
    (globalThis as { location?: Location }).location?.reload();
    return;
  }
  const rtl = LANGS.find((x) => x.id === l)?.rtl ?? false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  const Updates = await import("expo-updates");
  await Updates.reloadAsync().catch(() => undefined);
}
