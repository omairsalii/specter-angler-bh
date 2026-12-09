// Gulf maritime identity. Two palettes: the night sea with dhow gold, and the day: sand, pearl
// and deep teal. The palette is chosen once when the app opens (auto follows the clock), because
// styles are built when the screens load; changing it in settings restarts the app.
import { getSync, setSync } from "./lib/kv";
import { IS_AR } from "./i18n";

export type ThemeMode = "auto" | "day" | "night";

const NIGHT = {
  bg: "#06121a",
  card: "#0d2230",
  cardHi: "#15303f",
  line: "#1f3c4b",
  text: "#eef2f0",
  mute: "#9fb0b8",
  accent: "#d9b36c",
  accentHi: "#f3dca8",
  onAccent: "#1a1206",
  sea: "#2f6f76",
  teal: "#7fc6c9",
  good: "#5fd39a",
  mid: "#f0b44c",
  bad: "#e5675a",
  overlay: "rgba(4,12,18,0.95)",
  overlayLine: "rgba(217,179,108,0.3)",
  tabBg: "#040c12",
  tabLine: "#12242e",
  tabIdle: "#6f8192",
};

const DAY: typeof NIGHT = {
  bg: "#f6f1e7",
  card: "#fffaf1",
  cardHi: "#efe6d4",
  line: "#e2d6c0",
  text: "#10262e",
  mute: "#56696f",
  accent: "#0f4c5c",
  accentHi: "#a8742a",
  onAccent: "#fdf6ea",
  sea: "#2f6f76",
  teal: "#2f8f96",
  good: "#1d7a4a",
  mid: "#b26a00",
  bad: "#c0392b",
  overlay: "rgba(255,250,241,0.97)",
  overlayLine: "rgba(15,76,92,0.25)",
  tabBg: "#fffaf1",
  tabLine: "#e2d6c0",
  tabIdle: "#7d8c90",
};

const KEY = "sa.theme";

function readMode(): ThemeMode {
  const v = getSync(KEY);
  return v === "day" || v === "night" ? v : "auto";
}

export const saveMode = (m: ThemeMode) => setSync(KEY, m);

export const MODE: ThemeMode = readMode();
const h = new Date().getHours();
export const IS_DAY = MODE === "day" || (MODE === "auto" && h >= 6 && h < 18);

export const C = IS_DAY ? DAY : NIGHT;

/** Font families, loaded in the root layout. */
// El Messiri for Arabic headings; its Latin letters are hard to read (I looks like l), so English
// headings use the Kufi family's Latin.
export const F = {
  display: IS_AR ? "ElMessiri_700Bold" : "NotoKufiArabic_700Bold",
  displayMed: IS_AR ? "ElMessiri_500Medium" : "NotoKufiArabic_600SemiBold",
  reg: "NotoKufiArabic_400Regular",
  med: "NotoKufiArabic_500Medium",
  semi: "NotoKufiArabic_600SemiBold",
  bold: "NotoKufiArabic_700Bold",
};

export const R = { card: 20, chip: 999 };
