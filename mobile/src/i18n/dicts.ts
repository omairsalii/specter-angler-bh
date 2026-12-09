// One dictionary per language, keyed by the Arabic source text.
import en from "./en.json";
import es from "./es.json";
export const DICTS: Partial<Record<string, Record<string, string>>> & { en: Record<string, string> } = { en, es };
