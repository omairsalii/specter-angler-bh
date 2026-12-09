// A short trip plan for someone ashore: where, how, how many, and when we should be back.
import type { LatLng } from "./geo";
import { CRAFT_NAME, type Craft } from "./safety";
import { LOCALE, tt } from "../i18n";

export type TripPlan = {
  to: LatLng & { name: string };
  craft: Craft;
  people: number;
  back: Date;
  note?: string;
  /** Coast guard number in the angler's country, for the person ashore. */
  coastGuard?: string;
};

const two = (n: number) => String(n).padStart(2, "0");
export const clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

export function tripMessage(p: TripPlan, now = new Date()): string {
  const sameDay = p.back.toDateString() === now.toDateString();
  const when = sameDay ? tt("اليوم الساعة {0}", clock(p.back)) : tt("{0} الساعة {1}", p.back.toLocaleDateString(LOCALE), clock(p.back));
  const lines = [
    tt("خطة رحلة صيد"),
    tt("الوجهة: {0}", p.to.name),
    tt("الموقع على الخريطة:"),
    `https://maps.google.com/?q=${p.to.lat.toFixed(5)},${p.to.lng.toFixed(5)}`,
    tt("الوسيلة: {0}", CRAFT_NAME[p.craft]),
    tt("عدد الأشخاص: {0}", p.people),
    tt("موعد العودة: {0}", when),
  ];
  if (p.note?.trim()) lines.push(tt("ملاحظة: {0}", p.note.trim()));
  lines.push(tt("إن لم أتواصل معك بعد موعد العودة بساعة فاتصل بي، وإن لم أرد فاتصل بخفر السواحل{0}.", p.coastGuard ? tt(" على {0}", p.coastGuard) : ""));
  return lines.join("\n");
}
