import { getSync, setSync } from "../lib/kv";
export type Lang = "ar" | "en";
/** Saved choice, else the phone's language: Arabic for Arabic phones, English otherwise. */
export function readLang(): Lang {
  const v = getSync("sa.lang");
  if (v === "ar" || v === "en") return v;
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith("ar") ? "ar" : "en";
  } catch {
    return "ar";
  }
}
export const saveLang = (l: Lang) => setSync("sa.lang", l);
