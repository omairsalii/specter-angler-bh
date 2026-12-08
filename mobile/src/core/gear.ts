import type { MyGear } from "../lib/local";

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
  if (g.max != null && r[0] > g.max) return `الوزن المقترح أثقل من حد قصبتك (${g.max} غ). اختر أخف وزن في المدى، أو استعمل قصبة أقوى.`;
  if (g.max != null && r[1] > g.max) return `اختر وزنا لا يزيد على ${g.max} غ، وهو أعلى وزن رمي لقصبتك.`;
  if (g.min != null && r[1] < g.min) return `الوزن المقترح أخف من أقل وزن تناسبه قصبتك (${g.min} غ)، فسيصعب رميه بعيدا.`;
  return null;
}
