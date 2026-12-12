import { unzlibSync } from "fflate";
import { describe, expect, it } from "vitest";
import { boxId, encodePng, reliefImage } from "../src/core/relief";
import type { Box } from "../src/core/depth";

const box: Box = [50, 26, 50.1, 26.1]; // 12 × 12 cells
// Land in the west third, then the floor deepens towards the east.
const grid = { at: (_lat: number, lng: number) => (lng < 50.033 ? 0 : Math.round((lng - 50) * 400)) };

describe("sea-floor relief", () => {
  it("leaves land clear and shades the sea", () => {
    const r = reliefImage(grid, box);
    expect([r.width, r.height]).toEqual([12, 12]);
    const alpha = (row: number, col: number) => r.rgba[(row * r.width + col) * 4 + 3];
    expect(alpha(5, 1)).toBe(0); // land
    expect(alpha(5, 8)).toBeGreaterThan(0); // slope
  });

  it("lights floor that faces the north-west and darkens floor that faces away", () => {
    // Floor going down towards the east faces east, away from the light: dark pixels.
    const east = reliefImage(grid, box);
    const p = (6 * east.width + 8) * 4;
    expect(east.rgba[p]).toBe(0);
    // Floor going down towards the west faces west, towards the light: bright pixels.
    const west = reliefImage({ at: (_l: number, lng: number) => Math.round((50.1 - lng) * 400) + 1 }, box);
    expect(west.rgba[p]).toBe(255);
  });

  it("writes a valid PNG with the right size and pixels", () => {
    const r = reliefImage(grid, box);
    const png = encodePng(r);
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    const v = new DataView(png.buffer, png.byteOffset);
    expect([v.getUint32(16), v.getUint32(20)]).toEqual([12, 12]);
    const idatLen = v.getUint32(33);
    const raw = unzlibSync(png.subarray(41, 41 + idatLen));
    expect(raw.length).toBe((12 * 4 + 1) * 12);
    expect(raw[1 + 8 * 4 + 3]).toBe(r.rgba[8 * 4 + 3]);
  });

  it("names each box the same way every time", () => {
    expect(boxId(box)).toBe(boxId([50, 26, 50.1, 26.1]));
    expect(boxId(box)).not.toBe(boxId([50, 26, 50.2, 26.1]));
  });
});
