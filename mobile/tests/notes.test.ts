import { describe, expect, it } from "vitest";
import { checkNote, fromRow, NOTE_TAG_NAME, NOTE_TAGS, placeKey, REPORT_REASON_NAME, REPORT_REASONS } from "../src/core/notes";

// The same pattern as the check on place_notes.place_key in supabase/migrations/0003_place_notes.sql.
const SERVER_KEY = /^[a-z]+:[a-z]:-?[0-9]+\.[0-9]{4},-?[0-9]+\.[0-9]{4}$/;

describe("community notes", () => {
  it("makes a stable key the server accepts, also for negative coordinates", () => {
    expect(placeKey({ kind: "m", lat: 26.291944, lng: 50.657611 })).toBe("osm:m:26.2919,50.6576");
    expect(placeKey({ kind: "f", lat: -33.85, lng: -70.1 })).toBe("osm:f:-33.8500,-70.1000");
    for (const k of ["m", "f", "s", "h"] as const) expect(placeKey({ kind: k, lat: 1.23456, lng: -179.99999 })).toMatch(SERVER_KEY);
  });

  it("checks a note like the server does", () => {
    expect(checkNote("ok", null, [])).toMatch(/3/);
    expect(checkNote("   abc   ", null, [])).toBeNull();
    expect(checkNote("x".repeat(501), null, [])).toMatch(/500/);
    expect(checkNote("good place", 6, [])).not.toBeNull();
    expect(checkNote("good place", 0, [])).not.toBeNull();
    expect(checkNote("good place", 4, ["fuel_ok", "open"])).toBeNull();
    expect(checkNote("good place", null, ["fuel_ok", "open", "crowded", "hazard", "facilities", "closed"])).not.toBeNull();
    expect(checkNote("good place", null, ["nope"])).not.toBeNull();
  });

  it("reads a row and drops tags it does not know", () => {
    const n = fromRow({ id: "1", author: "a", rating: 4, tags: ["fuel_ok", "old_tag"], body: "hi there", lang: "ar", created_at: "2026-12-12T08:00:00Z" });
    expect(n.tags).toEqual(["fuel_ok"]);
    expect(n.createdAt).toBe(Date.parse("2026-12-12T08:00:00Z"));
    expect(fromRow({ id: "2", author: "b", rating: null, tags: null, body: "abc", lang: null, created_at: "2026-12-12T08:00:00Z" }).tags).toEqual([]);
  });

  it("names every tag and report reason", () => {
    for (const t of NOTE_TAGS) expect(NOTE_TAG_NAME[t]).toBeTruthy();
    for (const r of REPORT_REASONS) expect(REPORT_REASON_NAME[r]).toBeTruthy();
  });
});
