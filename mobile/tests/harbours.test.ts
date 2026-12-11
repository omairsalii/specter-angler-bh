import { gzipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { harboursGeoJSON, harboursForView, parseHarbourTile, HARBOUR_KIND_NAME } from "../src/core/harbours";

const tile = (rows: unknown[]) => gzipSync(strToU8(JSON.stringify({ rows })));

describe("harbours", () => {
  it("parses a tile and drops broken rows", () => {
    const l = parseHarbourTile(
      tile([
        ["m", "مرسى البديع", "Budaiya Marina", 26.21, 50.45, { fuel: 1, berths: "80" }],
        ["f", "", "Fuel dock", 26.2, 50.6],
        ["x", "bad kind", "", 1, 1, {}],
        ["s", "no coords", "", null, 2, {}],
      ]),
    );
    expect(l.map((h) => h.kind)).toEqual(["m", "f"]);
    expect(l[0].info.berths).toBe("80");
    expect(l[1].info).toEqual({});
  });

  it("keeps the list index on each pin after sorting fuel to the top", () => {
    const l = parseHarbourTile(tile([["f", "A", "", 1, 1], ["s", "B", "", 2, 2], ["m", "C", "", 3, 3, { fuel: 1 }]]));
    const fc = harboursGeoJSON(l);
    expect(fc.features.map((f) => f.properties!.kind)).toEqual(["s", "m", "f"]);
    for (const f of fc.features) expect(l[f.properties!.i].name).toBe(f.properties!.name);
    expect(fc.features.find((f) => f.properties!.kind === "m")!.properties!.fuel).toBe(1);
  });

  it("shows nothing when zoomed out, and nothing on web or tests (no download)", async () => {
    expect(await harboursForView(50.5, 26.2, 5)).toBeNull();
    expect(await harboursForView(50.5, 26.2, 10, [50, 26, 51, 27])).toBeNull();
  });

  it("names every kind", () => {
    expect(Object.keys(HARBOUR_KIND_NAME).sort()).toEqual(["f", "h", "m", "s"]);
  });
});
