// Language when nothing platform-specific is available (tests, tools): Arabic.
export type Lang = "ar" | "en";
export const readLang = (): Lang => "ar";
export const saveLang = (_l: Lang): void => {};
