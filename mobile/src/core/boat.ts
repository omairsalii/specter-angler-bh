// Advice that only makes sense from a boat, jet ski or kayak: trolling, vertical jigging and fuel range.
import type { Craft } from "./safety";

export type BoatTip = { title: string; lines: string[] };

/** Trolling and jigging tips for the depth under the boat (metres) and the drift (wind km/h). */
export function boatTips(craft: Craft, depthM: number, wind: number): BoatTip[] {
  if (craft === "shore") return [];
  const tips: BoatTip[] = [];

  // Trolling: diving lures at 5-8 kn for kingfish and barracuda, slower from a kayak.
  if (craft === "kayak") {
    tips.push({
      title: "الجر خلف الكاياك",
      lines: [
        "سرعة تجديف 2 إلى 3 عقدة، وطعم غاطس صغير 7 إلى 11 سم يغوص 1 إلى 3 م.",
        "اترك 20 إلى 30 م من الخيط خلفك، وثبت السنارة في حامل حتى لا تسحبها سمكة كبيرة.",
      ],
    });
  } else {
    tips.push({
      title: "الجر (ترولنق)",
      lines: [
        "سرعة 5 إلى 8 عقدة للكنعد والباراكودا، وأبطأ من ذلك (3 إلى 5) للمغواص قرب الشعاب.",
        depthM < 6
          ? "الماء ضحل: استعمل طعما يغوص 1 إلى 2 م حتى لا يعلق بالقاع."
          : depthM < 15
            ? "عمق متوسط: طعم يغوص 3 إلى 5 م، أو رصاص مجداف مع طعم سطحي."
            : "ماء عميق: طعم يغوص 6 إلى 9 م أو رصاص غاطس، وجرب حواف الشعاب.",
        "اترك 30 إلى 50 م خلف القارب، ونوع بين خطين على مسافتين مختلفتين، واستعمل سلكا معدنيا للكنعد.",
      ],
    });
  }

  // Vertical jig: about 2 g per metre of depth in calm water (minimum 20 g), heavier when the drift is fast.
  const drift = wind >= 20 ? 1.5 : wind >= 12 ? 1.25 : 1;
  const g = Math.round((Math.max(depthM, 5) * 2 * drift) / 10) * 10;
  const lo = Math.max(20, g - 10), hi = Math.max(lo + 20, g + 20);
  tips.push({
    title: "الجك العمودي",
    lines: [
      `على عمق ${Math.round(depthM)} م: جك ${lo} إلى ${hi} غ${drift > 1 ? "، ثقلناه لأن الريح تسرع الانجراف" : ""}.`,
      "أنزله حتى القاع ثم ارفعه بقفزات قصيرة، والضربة غالبا وهو ينزل، فابق على تماس مع الخيط.",
      depthM >= 20 ? "على هذا العمق يفيد الجك البطيء (سلو جك) مع خيط مضفور رفيع." : "في الماء الضحل يكفي جك خفيف أو ملعقة.",
    ],
  });
  return tips;
}

export type Range = {
  hours: number;
  totalNm: number;
  /** Rule of thirds: a third out, a third back, a third in reserve. */
  outNm: number;
  outKm: number;
};

/** Fuel range from litres in the tank, consumption in litres per hour and cruising speed in knots. */
export function fuelRange(litres: number, lph: number, kn: number): Range | null {
  if (!(litres > 0 && lph > 0 && kn > 0)) return null;
  const hours = litres / lph;
  const totalNm = hours * kn;
  const outNm = totalNm / 3;
  return { hours, totalNm, outNm, outKm: outNm * 1.852 };
}

/** Typical values to prefill the calculator (rough, the owner should use his own). */
export const RANGE_DEFAULTS: Partial<Record<Craft, { litres: number; lph: number; kn: number }>> = {
  jetski: { litres: 60, lph: 20, kn: 25 },
  boat: { litres: 200, lph: 30, kn: 18 },
  yacht: { litres: 800, lph: 60, kn: 12 },
};
