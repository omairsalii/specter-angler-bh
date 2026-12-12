import { gzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { depthCovers, depthForView } from "../src/core/depth";
import { depthKey, depthKeys, mergeDepth, parseDepthTile } from "../src/core/worldDepth";

function pack(lat0: number, lon0: number, fill: number) {
  const idx = { s: lat0 + 1 / 480, w: lon0 + 1 / 480, dlat: 1 / 120, dlon: 1 / 120, rows: 600, cols: 600, box: [lon0, lat0, lon0 + 5, lat0 + 5], source: "test" };
  const js = new TextEncoder().encode(JSON.stringify({ idx, bands: { type: "FeatureCollection", features: [{ type: "Feature", properties: { b: 1 }, geometry: null }] }, contours: { type: "FeatureCollection", features: [] } }));
  const out = new Uint8Array(4 + js.length + 360000);
  new DataView(out.buffer).setUint32(0, js.length, true);
  out.set(js, 4);
  out.fill(fill, 4 + js.length);
  return gzipSync(out);
}

describe("world depth packs", () => {
  it("names tiles by their south-west corner", () => {
    expect(depthKey(36.7, -9.2)).toBe("35_-10");
    expect(depthKey(-33.9, 151.2)).toBe("-35_150");
    expect(depthKey(10, 181)).toBe("10_-180");
  });
  it("loads the tiles on screen, up to four", () => {
    expect(depthKeys(-9.2, 36.7, [-9.5, 36.5, -8.9, 36.9])).toEqual(["35_-10"]);
    expect(depthKeys(-5.1, 35.1, [-5.5, 34.8, -4.5, 35.4]).sort()).toEqual(["30_-10", "30_-5", "35_-10", "35_-5"]);
    expect(depthKeys(0, 0, [-20, -20, 20, 20])).toEqual(["0_0"]);
  });
  it("reads a pack and answers depth here", () => {
    const d = parseDepthTile(pack(35, -10, 12));
    expect(d.grid.at(36.7, -9.2)).toBe(12);
    expect(d.grid.at(41, -9.2)).toBeNull();
    expect(depthCovers(d, -9.2, 36.7)).toBe(true);
    expect(depthCovers(d, -4, 36.7)).toBe(false);
    const m = mergeDepth([d, parseDepthTile(pack(35, -5, 30))]);
    expect(m.grid.at(36, -4)).toBe(30);
    expect(m.bands.features.length).toBe(2);
  });
  it("uses the bundled Gulf layer inside the Gulf and nothing when zoomed far out", async () => {
    expect((await depthForView(50.6, 26.2, 10))?.grid.at(26.8, 51.5)).toBe(60);
    expect(await depthForView(-9.2, 36.7, 4)).toBeNull();
  });
});

import { countryHits } from "../src/core/search";
describe("country search", () => {
  const cs = [
    { name: "الأردن", lat: 29.52, lng: 34.99, region: "x" },
    { name: "الإمارات", lat: 25.2, lng: 55.15, region: "x" },
  ];
  it("finds a country by its name, with or without al-", () => {
    expect(countryHits(cs, "الاردن")[0]?.lat).toBe(29.52);
    expect(countryHits(cs, "اردن")[0]?.lat).toBe(29.52);
    expect(countryHits(cs, "جدة")).toEqual([]);
  });
});

import { cityHits, type CityRow } from "../src/core/search";
import { COUNTRIES } from "../src/core/countries";
import { countryHits as ch } from "../src/core/search";
const WORLD = require("../src/data/places/world_cities.json") as CityRow[];

describe("search by everyday names", () => {
  it("finds the USA from امريكا, أمريكا and USA, and Britain from بريطانيا", () => {
    for (const q of ["امريكا", "أمريكا", "USA", "america"]) expect(ch(COUNTRIES, q)[0]?.lat).toBeCloseTo(27.95, 1);
    expect(ch(COUNTRIES, "بريطانيا")[0]?.lng).toBeCloseTo(-4.14, 1);
    expect(ch(COUNTRIES, "الامارات").length).toBe(1);
  });
  it("sends نيويورك and New York to the city, not to an island in Dubai", () => {
    for (const q of ["نيويورك", "new york", "New Yo"]) {
      const h = cityHits(WORLD, q)[0];
      expect(h.lat).toBeCloseTo(40.71, 1);
      expect(h.big).toBe(true);
    }
    expect(cityHits(WORLD, "سيدني")[0].lng).toBeCloseTo(151.2, 1);
    expect(cityHits(WORLD, "ab")).toEqual([]);
  });
});
