// Arabic is the source language: every Arabic string in the code is wrapped in tt(), and the
// English text comes from en.json keyed by the Arabic. A missing English entry falls back to Arabic.
// The language is fixed when the app starts (like the theme); changing it reloads the app.
import { readLang, saveLang, type Lang } from "./lang";
import EN from "./en.json";

export type { Lang };
export const LANG: Lang = readLang();
export const IS_AR = LANG === "ar";
export const IS_RTL = IS_AR;
/** For Intl date and number formats: Latin digits in both languages. */
export const LOCALE = IS_AR ? "ar-BH-u-nu-latn" : "en-GB";

const DICT = EN as Record<string, string>;

/** tt("جهزت {0} تنبيهات", n): {0}, {1}… are filled in order. */
export function tt(ar: string, ...args: unknown[]): string {
  const s = IS_AR ? ar : DICT[ar] ?? ar;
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
  I18nManager.allowRTL(l === "ar");
  I18nManager.forceRTL(l === "ar");
  const Updates = await import("expo-updates");
  await Updates.reloadAsync().catch(() => undefined);
}
