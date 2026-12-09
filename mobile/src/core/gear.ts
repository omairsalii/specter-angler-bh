import type { MyGear } from "../lib/local";
import { tt } from "../i18n";

/** Grams range in a text like "10–20 غ" or "20 إلى 40 غ". */
export function gramsRange(s: string): [number, number] | null {
  const n = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!n.length) return null;
  return [Math.min(...n), Math.max(...n)];
}

/** A warning when the suggested lure weight does not suit the angler's rod. */
export function gearWarning(weight: string, g: MyGear | null): string | null {
  if (!g || (g.min == null && g.max == null)) return null;
  const r = gramsRange(weight);
  if (!r) return null;
  if (g.max != null && r[0] > g.max) return tt("الوزن المقترح أثقل من حد قصبتك ({0} غ). اختر أخف وزن في المدى، أو استعمل قصبة أقوى.", g.max);
  if (g.max != null && r[1] > g.max) return tt("اختر وزنا لا يزيد على {0} غ، وهو أعلى وزن رمي لقصبتك.", g.max);
  if (g.min != null && r[1] < g.min) return tt("الوزن المقترح أخف من أقل وزن تناسبه قصبتك ({0} غ)، فسيصعب رميه بعيدا.", g.min);
  return null;
}
