// Same lists as the web app's log.
import { myFishName } from "../lib/fishPrefs";
import { tt } from "../i18n";

export const LURES = ["سطحي (بوبر / ستكبيت)", "جك معدني", "فاست جك", "سلو جك", "سوفت بيت", "منو (طعم سمكة)", "ملعقة", "آخر"];
export const COLORS = ["فضي / طبيعي", "أبيض / لؤلؤي", "شارتروز / أخضر فاقع", "وردي / برتقالي", "أسود / بنفسجي", "ذهبي", "آخر"];
export const FISH: { id: string; ar: string }[] = [
  { id: "hamour", ar: "الهامور" },
  { id: "kanad", ar: "الكنعد" },
  { id: "jesh", ar: "الجش" },
  { id: "queen", ar: "سمكة الملكة" },
  { id: "shaari", ar: "الشعري" },
  { id: "safi", ar: "الصافي" },
  { id: "sobaity", ar: "السبيطي" },
  { id: "faskar", ar: "الفسكر" },
  { id: "barracuda", ar: "الباراكودا" },
  { id: "catfish", ar: "سمك القط البحري" },
  { id: "stingray", ar: "الراي اللاسع (اللخمة)" },
  { id: "stonefish", ar: "السمكة الحجرية" },
];
export const fishName = (id: string) =>
  id === "other" ? tt("نوع آخر") : id ? (myFishName(id) ?? tt(FISH.find((f) => f.id === id)?.ar ?? id)) : tt("لا شيء");
/** Lures and colours are saved in Arabic (so the log reads the same in both languages); shown translated. */
export const label = (stored: string) => tt(stored);
export const MAX_PHOTOS = 4;
