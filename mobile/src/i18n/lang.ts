// Language when nothing platform-specific is available (tests, tools): Arabic.
import type { Lang } from "./langs";
export type { Lang };
export const readLang = (): Lang => "ar";
export const saveLang = (_l: Lang): void => {};
