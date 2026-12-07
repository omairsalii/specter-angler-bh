// Gulf countries the app covers. The point is at sea off the main coastal city, used as the
// starting place until the angler saves his own spots, and to open the map in the right area.
export type CountryId = "bh" | "kw" | "sa" | "qa" | "ae" | "om";

export type Country = { id: CountryId; name: string; lat: number; lng: number; zoom: number; note?: string };

export const COUNTRIES: Country[] = [
  { id: "bh", name: "البحرين", lat: 26.1, lng: 50.55, zoom: 9.2 },
  { id: "kw", name: "الكويت", lat: 29.36, lng: 48.05, zoom: 9 },
  { id: "sa", name: "السعودية", lat: 26.45, lng: 50.25, zoom: 9, note: "ساحل البحر الأحمر: الطقس والتقييم يعملان، وأوقات المد غير متوفرة بعد." },
  { id: "qa", name: "قطر", lat: 25.3, lng: 51.6, zoom: 9 },
  { id: "ae", name: "الإمارات", lat: 25.2, lng: 55.15, zoom: 8.5 },
  { id: "om", name: "عمان", lat: 23.65, lng: 58.65, zoom: 8.5, note: "جنوب عمان (ظفار وبحر العرب): الطقس والتقييم يعملان، وأوقات المد غير متوفرة بعد." },
];

export const countryById = (id: string | null | undefined): Country => COUNTRIES.find((c) => c.id === id) ?? COUNTRIES[0];
