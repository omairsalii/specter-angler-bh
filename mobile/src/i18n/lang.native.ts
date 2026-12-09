import { getSync, setSync } from "../lib/kv";
import { fromLocale, isLang, type Lang } from "./langs";
export type { Lang };
/** Saved choice, else the phone's language. */
export function readLang(): Lang {
  const v = getSync("sa.lang");
  if (isLang(v)) return v;
  try {
    return fromLocale(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return "ar";
  }
}
export const saveLang = (l: Lang) => setSync("sa.lang", l);
