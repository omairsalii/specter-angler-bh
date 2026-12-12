// Seas for the fish guide, and the seas each country fishes in (the first one is shown first).
import { tt } from "../i18n";

export const SEAS = ["gulf", "redsea", "arabian", "med", "atl_e", "atl_w", "pac_e", "asia", "aus"] as const;
export type Sea = (typeof SEAS)[number];

export const SEA_NAME: Record<Sea, string> = {
  gulf: tt("الخليج العربي"),
  redsea: tt("البحر الأحمر"),
  arabian: tt("بحر العرب والمحيط الهندي"),
  med: tt("البحر المتوسط والأسود"),
  atl_e: tt("شرق الأطلسي (أوروبا وأفريقيا)"),
  atl_w: tt("غرب الأطلسي والكاريبي"),
  pac_e: tt("شرق المحيط الهادئ (الأمريكتان)"),
  asia: tt("جنوب وشرق آسيا"),
  aus: tt("أستراليا ونيوزيلندا"),
};

const BY_COUNTRY: Record<string, Sea[]> = {
  bh: ["gulf"], kw: ["gulf"], qa: ["gulf"], iq: ["gulf"], ae: ["gulf", "arabian"], sa: ["gulf", "redsea"], om: ["arabian", "gulf"], ir: ["gulf", "arabian"],
  eg: ["redsea", "med"], jo: ["redsea"], sd: ["redsea"], er: ["redsea"], dj: ["redsea", "arabian"], ye: ["redsea", "arabian"],
  so: ["arabian"], km: ["arabian"], pk: ["arabian"], in: ["arabian", "asia"], lk: ["arabian", "asia"], mv: ["arabian"], bd: ["asia"],
  ke: ["arabian"], tz: ["arabian"], mz: ["arabian"], mg: ["arabian"], mu: ["arabian"], sc: ["arabian"], za: ["arabian", "atl_e"],
  lb: ["med"], sy: ["med"], ps: ["med"], ly: ["med"], tn: ["med"], dz: ["med"], tr: ["med"], gr: ["med"], it: ["med"], hr: ["med"],
  mt: ["med"], cy: ["med"], al: ["med"], me: ["med"], ro: ["med"], bg: ["med"], ge: ["med"], ua: ["med"],
  ma: ["atl_e", "med"], es: ["med", "atl_e"], fr: ["atl_e", "med"], pt: ["atl_e"], gb: ["atl_e"], ie: ["atl_e"], nl: ["atl_e"], de: ["atl_e"],
  dk: ["atl_e"], no: ["atl_e"], se: ["atl_e"], fi: ["atl_e"], pl: ["atl_e"], is: ["atl_e"], ru: ["atl_e", "med"],
  mr: ["atl_e"], sn: ["atl_e"], gh: ["atl_e"], ng: ["atl_e"], na: ["atl_e"],
  us: ["atl_w", "pac_e"], ca: ["atl_w", "pac_e"], mx: ["atl_w", "pac_e"], cu: ["atl_w"], bs: ["atl_w"], jm: ["atl_w"], do: ["atl_w"], tt: ["atl_w"],
  br: ["atl_w"], ar: ["atl_w"], uy: ["atl_w"], ve: ["atl_w"], co: ["atl_w", "pac_e"], pa: ["atl_w", "pac_e"], cr: ["pac_e", "atl_w"],
  pe: ["pac_e"], cl: ["pac_e"], ec: ["pac_e"],
  th: ["asia"], my: ["asia"], sg: ["asia"], id: ["asia", "aus"], ph: ["asia"], vn: ["asia"], cn: ["asia"], hk: ["asia"], tw: ["asia"], kr: ["asia"], jp: ["asia"],
  au: ["aus"], nz: ["aus"], fj: ["aus"],
};

/** The seas of the angler's country, Gulf first if unknown. */
export const seasFor = (country?: string): Sea[] => BY_COUNTRY[country ?? ""] ?? ["gulf"];
