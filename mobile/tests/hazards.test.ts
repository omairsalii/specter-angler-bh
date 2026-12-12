import { gzipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { HAZARD_KIND_NAME, HAZARD_LEVEL_NAME, hazardsForView, hazardsGeoJSON, parseHazardTile } from "../src/core/hazards";
import { placeKey } from "../src/core/notes";

const tile = (rows: unknown[]) => gzipSync(strToU8(JSON.stringify({ rows })));

describe("wrecks and hazards", () => {
  it("parses a tile, drops broken rows, and puts dangers on top", () => {
    const l = parseHazardTile(
      tile([
        ["w", "", "", 26.1, 50.7, { depth: 12.4, danger: 1, cat: "dangerous" }],
        ["r", "Rock", "", 26.2, 50.8, { level: "awash" }],
        ["x", "bad", "", 1, 1, {}],
        ["o", "", "", 26.3, null, {}],
      ]),
    );
    expect(l.map((h) => h.kind)).toEqual(["w", "r"]);
    const fc = hazardsGeoJSON(l);
    expect(fc.features.map((f) => f.properties!.kind)).toEqual(["r", "w"]);
    expect(fc.features[1].properties!.label).toBe("12.4 m");
    for (const f of fc.features) expect(l[f.properties!.i].kind).toBe(f.properties!.kind);
  });

  it("gives every wreck a notes key the server accepts", () => {
    expect(placeKey({ kind: "w", lat: 26.1, lng: 50.7 })).toMatch(/^[a-z]+:[a-z]:-?[0-9]+\.[0-9]{4},-?[0-9]+\.[0-9]{4}$/);
  });

  it("is quiet when zoomed out or with no download (web, tests)", async () => {
    expect(await hazardsForView(50.7, 26.1, 6)).toBeNull();
    expect(await hazardsForView(50.7, 26.1, 10)).toBeNull();
  });

  it("names every kind and water level", () => {
    expect(Object.keys(HAZARD_KIND_NAME).sort()).toEqual(["o", "r", "w"]);
    expect(Object.keys(HAZARD_LEVEL_NAME).length).toBe(4);
  });
});
