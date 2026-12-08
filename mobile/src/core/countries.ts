// Gulf countries the app covers. The point is at sea off the main coastal city, used as the
// starting place until the angler saves his own spots, and to open the map in the right area.
export type CountryId = "bh" | "kw" | "sa" | "qa" | "ae" | "om";

export type Emergency = { label: string; number: string; note?: string };
export type Country = {
  id: CountryId; name: string; lat: number; lng: number; zoom: number; note?: string;
  /** Numbers to call at sea, from each country's official channels (checked December 2026). */
  sea: Emergency[];
  /** The authority for fishing rules: closed seasons, minimum sizes, licences. */
  fisheries: string;
};

export const COUNTRIES: Country[] = [
  { id: "bh", name: "البحرين", lat: 26.1, lng: 50.55, zoom: 9.2, sea: [{ label: "خفر السواحل", number: "994" }, { label: "الطوارئ العامة", number: "999" }], fisheries: "إدارة الثروة السمكية (وزارة شؤون البلديات والزراعة)" },
  { id: "kw", name: "الكويت", lat: 29.36, lng: 48.05, zoom: 9, sea: [{ label: "خفر السواحل", number: "1880888", note: "يطلب إبلاغهم قبل الخروج للبحر" }, { label: "الطوارئ العامة", number: "112" }], fisheries: "الهيئة العامة لشؤون الزراعة والثروة السمكية" },
  { id: "sa", name: "السعودية", lat: 26.45, lng: 50.25, zoom: 9, note: "ساحل البحر الأحمر: الطقس والتقييم يعملان، وأوقات المد غير متوفرة بعد.", sea: [{ label: "حرس الحدود", number: "911", note: "مكة المكرمة والمدينة المنورة والشرقية" }, { label: "حرس الحدود", number: "994", note: "بقية المناطق" }], fisheries: "وزارة البيئة والمياه والزراعة" },
  { id: "qa", name: "قطر", lat: 25.3, lng: 51.6, zoom: 9, sea: [{ label: "الطوارئ (ومنها أمن السواحل)", number: "999" }], fisheries: "وزارة البلدية (إدارة الثروة السمكية)" },
  { id: "ae", name: "الإمارات", lat: 25.2, lng: 55.15, zoom: 8.5, sea: [{ label: "خفر السواحل", number: "996" }, { label: "البحث والإنقاذ", number: "995" }, { label: "الطوارئ العامة", number: "999" }], fisheries: "وزارة التغير المناخي والبيئة، والجهة البيئية في كل إمارة" },
  { id: "om", name: "عمان", lat: 23.65, lng: 58.65, zoom: 8.5, note: "جنوب عمان (ظفار وبحر العرب): الطقس والتقييم يعملان، وأوقات المد غير متوفرة بعد.", sea: [{ label: "شرطة عمان السلطانية (والخفر)", number: "9999" }], fisheries: "وزارة الثروة الزراعية والسمكية وموارد المياه" },
];

export const countryById = (id: string | null | undefined): Country => COUNTRIES.find((c) => c.id === id) ?? COUNTRIES[0];
