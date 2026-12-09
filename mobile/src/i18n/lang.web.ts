import { getSync, setSync } from "../lib/kv";
import { fromLocale, isLang, type Lang } from "./langs";
export type { Lang };
export function readLang(): Lang {
  const v = getSync("sa.lang");
  if (isLang(v)) return v;
  return typeof navigator !== "undefined" ? fromLocale(navigator.language) : "ar";
}
export const saveLang = (l: Lang) => setSync("sa.lang", l);
