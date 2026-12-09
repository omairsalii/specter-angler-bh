// Each Gulf country's traditional boat and coastline, drawn as simple silhouettes.
// Boat paths sit in a 120 x 70 box with the waterline near y = 60.
import type { CountryId } from "../../core/countries";
import { tt } from "../../i18n";

export type Boat = { name: string; hull: string; sails: string[]; frame?: string };

export const BOATS: Record<CountryId, Boat> = {
  bh: { name: tt("السنبوك"), hull: "M4 46 L20 46 Q60 64 110 50 L116 40 L104 58 Q60 70 12 60 Z", sails: ["M58 50 L56 2 Q86 18 100 46 Z"] },
  kw: { name: tt("البوم"), hull: "M0 42 Q30 62 60 62 Q90 62 120 42 L110 56 Q60 70 10 56 Z", sails: ["M64 54 L62 0 Q92 18 106 50 Z", "M34 56 L33 18 Q50 30 56 52 Z"] },
  sa: { name: tt("الهوري"), hull: "M4 54 Q60 68 116 54 Q60 62 4 54 Z", sails: ["M70 56 L94 20 L97 22 L74 58 Z"] },
  qa: { name: tt("الجالبوت"), hull: "M8 36 L12 60 Q60 68 112 52 L116 42 Q60 58 8 36 Z", sails: ["M56 54 L54 4 Q84 20 98 50 Z"] },
  ae: { name: tt("العبرة"), hull: "M6 54 H114 L110 62 H10 Z", sails: ["M18 38 H102 L98 33 H22 Z"], frame: "M26 38 V54 M94 38 V54 M60 38 V54" },
  om: { name: tt("الغنجة"), hull: "M6 50 Q60 68 100 54 L100 30 L114 30 L112 58 Q60 72 14 60 Z", sails: ["M60 54 L58 6 Q86 20 98 50 Z", "M30 56 L29 22 Q44 32 50 54 Z"] },
};

/** Far shore on the horizon, in a 400 x 40 box (y = 40 is the waterline). */
export const SHORES: Record<CountryId, string> = {
  bh: "M0 40 Q60 30 120 36 T260 34 T400 38 V40 H0Z",
  kw: "M240 40 Q300 28 400 34 V40 H240Z",
  sa: "M0 40 Q120 26 260 36 T400 32 V40 H0Z",
  qa: "M0 40 Q80 30 160 36 Q240 42 320 32 Q360 28 400 34 V40 H0Z",
  ae: "M260 40 V30 H276 V22 H288 V30 H300 V16 H310 V30 H330 V26 H344 V40Z",
  om: "M0 40 L50 8 L95 32 L140 4 L190 30 L240 14 L290 34 L340 18 L400 30 V40 H0Z",
};

/** Gulf countries have their own boat and shore; elsewhere a generic fishing boat and a low coast. */
const GENERIC: Boat = { name: tt("قارب صيد"), hull: "M6 46 L114 46 L106 60 Q60 66 14 60 Z", sails: [], frame: "M70 46 V30 H92 V46 M60 46 V12" };
export const boatFor = (id: string): Boat => BOATS[id] ?? GENERIC;
export const shoreFor = (id: string): string => SHORES[id] ?? "M0 40 Q100 32 200 36 T400 34 V40 H0Z";
