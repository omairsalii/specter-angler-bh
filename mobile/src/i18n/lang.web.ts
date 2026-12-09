import { getSync, setSync } from "../lib/kv";
export type Lang = "ar" | "en";
export function readLang(): Lang {
  const v = getSync("sa.lang");
  if (v === "ar" || v === "en") return v;
  return typeof navigator !== "undefined" && !navigator.language.toLowerCase().startsWith("ar") ? "en" : "ar";
}
export const saveLang = (l: Lang) => setSync("sa.lang", l);
