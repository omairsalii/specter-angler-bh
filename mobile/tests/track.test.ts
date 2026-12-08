import { describe, expect, it } from "vitest";
import { addFix, backLegs, circle, driftM, simplify, trackKm } from "../src/core/track";

const line = (n: number) => Array.from({ length: n }, (_, i) => ({ lat: 26 + i * 0.001, lng: 50.6 + (i < n / 2 ? 0 : (i - n / 2) * 0.001) }));

describe("track", () => {
  it("adds fixes only after moving", () => {
    let t = addFix([], { lat: 26, lng: 50 });
    t = addFix(t, { lat: 26.00005, lng: 50 }); // ~5 m
    expect(t).toHaveLength(1);
    t = addFix(t, { lat: 26.0005, lng: 50 }); // ~55 m
    expect(t).toHaveLength(2);
  });
  it("simplifies a straight run to its ends and keeps the corner", () => {
    const s = simplify(line(40));
    expect(s.length).toBeGreaterThanOrEqual(3);
    expect(s.length).toBeLessThan(6);
  });
  it("goes back along the track to the start", () => {
    const t = line(40);
    const legs = backLegs(t, t[t.length - 1]);
    expect(legs.length).toBeGreaterThanOrEqual(2);
    expect(legs[legs.length - 1].to.lat).toBeCloseTo(t[0].lat, 5);
    expect(legs[legs.length - 1].to.name).toBe("نقطة البداية");
    expect(trackKm(t)).toBeGreaterThan(3);
  });
  it("anchor drift and circle", () => {
    expect(driftM({ lat: 26, lng: 50 }, { lat: 26.0009, lng: 50 })).toBeCloseTo(100, -1);
    const c = circle({ lat: 26, lng: 50 }, 50);
    expect(c[0]).toEqual(c[c.length - 1]);
  });
});
