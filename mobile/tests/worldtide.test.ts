import { describe, expect, it } from "vitest";
import { parseTile, tileKey } from "../src/core/worldTide";

describe("world tide packs", () => {
  it("names the 10-degree tile, west of Greenwich too", () => {
    expect(tileKey(26.2, 50.6)).toBe("20_50");
    expect(tileKey(-33.9, 18.4)).toBe("-40_10");
    expect(tileKey(36.1, -5.3)).toBe("30_-10");
    expect(tileKey(10, 190)).toBe("10_-170");
  });
  it("reads a tile file", () => {
    const head = new TextEncoder().encode(JSON.stringify({ grid: { lat0: 20, lon0: 50, dlat: 1, dlon: 1, nlat: 3, nlon: 3 }, constituents: ["M2"], sea_runs: [[4, 1]] }));
    const buf = new Uint8Array(4 + head.length + 4);
    new DataView(buf.buffer).setUint32(0, head.length, true);
    buf.set(head, 4);
    new DataView(buf.buffer).setInt16(4 + head.length, 500, true);
    new DataView(buf.buffer).setInt16(6 + head.length, 90 * 50, true);
    const c = parseTile(buf).constituentsAt(21, 51)!;
    expect(c[0].amplitude).toBeCloseTo(0.5, 3);
    expect(c[0].phase).toBeCloseTo(90, 1);
  });
});
