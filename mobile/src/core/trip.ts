// A short trip plan for someone ashore: where, how, how many, and when we should be back.
import type { LatLng } from "./geo";
import { CRAFT_NAME, type Craft } from "./safety";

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
  const when = sameDay ? `اليوم الساعة ${clock(p.back)}` : `${p.back.toLocaleDateString("ar")} الساعة ${clock(p.back)}`;
  const lines = [
    "خطة رحلة صيد",
    `الوجهة: ${p.to.name}`,
    "الموقع على الخريطة:",
    `https://maps.google.com/?q=${p.to.lat.toFixed(5)},${p.to.lng.toFixed(5)}`,
    `الوسيلة: ${CRAFT_NAME[p.craft]}`,
    `عدد الأشخاص: ${p.people}`,
    `موعد العودة: ${when}`,
  ];
  if (p.note?.trim()) lines.push(`ملاحظة: ${p.note.trim()}`);
  lines.push(`إن لم أتواصل معك بعد موعد العودة بساعة فاتصل بي، وإن لم أرد فاتصل بخفر السواحل${p.coastGuard ? ` على ${p.coastGuard}` : ""}.`);
  return lines.join("\n");
}
