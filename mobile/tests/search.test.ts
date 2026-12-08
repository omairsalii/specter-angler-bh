import { describe, expect, it } from "vitest";
import { parseCoords, photonHits } from "../src/core/search";

describe("map search", () => {
  it("reads decimal coordinates, Arabic digits too", () => {
    expect(parseCoords("26.21, 50.61")).toEqual({ lat: 26.21, lng: 50.61 });
    expect(parseCoords("٢٦٫٢١، ٥٠٫٦١")).toEqual({ lat: 26.21, lng: 50.61 });
  });
  it("reads degrees and minutes with hemispheres in any order", () => {
    const p = parseCoords("N26°12.600' E050°36.600'")!;
    expect(p.lat).toBeCloseTo(26.21, 3);
    expect(p.lng).toBeCloseTo(50.61, 3);
    const q = parseCoords("50 36.6E 26 12.6N")!;
    expect(q.lat).toBeCloseTo(26.21, 3);
  });
  it("is not fooled by place names", () => {
    expect(parseCoords("فشت العظم")).toBeNull();
    expect(parseCoords("Road 5156")).toBeNull();
  });
  it("turns Photon results into hits without duplicates", () => {
    const f = (name: string, city?: string) => ({ geometry: { coordinates: [50.6, 26.2] as [number, number] }, properties: { name, city, country: "البحرين" } });
    const hits = photonHits({ features: [f("سترة", "سترة"), f("سترة", "سترة"), f("عسكر")] });
    expect(hits).toHaveLength(2);
    expect(hits[0].sub).toBe("البحرين");
  });
});

import { searchPlaces, type PlaceRow } from "../src/core/search";
describe("offline places", () => {
  const rows: PlaceRow[] = [
    ["حوار", "Hawar", 25.31, 51.45, "منطقة"],
    ["جزر حوار", "Hawar Islands", 25.65, 50.78, "جزر"],
    ["فشت العظم", "Fasht al Adhm", 26.2, 50.85, "فشت"],
    ["", "Sitra Marina", 26.15, 50.65, "مرسى"],
  ];
  it("puts the sea feature first and folds letters", () => {
    expect(searchPlaces(rows, "حوار", { lat: 26.1, lng: 50.6 })[0].name).toBe("جزر حوار");
    expect(searchPlaces(rows, "فشت العضم").length).toBe(0);
    expect(searchPlaces(rows, "العظم")[0].name).toBe("فشت العظم");
    expect(searchPlaces(rows, "sitra")[0].name).toBe("Sitra Marina");
  });
});
