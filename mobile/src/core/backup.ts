// Backup without an account: the angler's spots as a file he keeps, and GPX for Google Earth or a chartplotter.
import type { Spot } from "../lib/local";
import { tt } from "../i18n";

export function spotsJson(spots: Spot[]): string {
  return JSON.stringify({ app: "gulf-angler", v: 1, at: new Date().toISOString(), spots: spots.map(({ remoteId: _r, ...s }) => s) }, null, 1);
}

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);

export function spotsGpx(spots: Spot[]): string {
  const w = spots.map((s) => `  <wpt lat="${s.lat.toFixed(6)}" lon="${s.lng.toFixed(6)}"><name>${xml(s.name)}</name></wpt>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Gulf Angler" xmlns="http://www.topografix.com/GPX/1/1">\n${w}\n</gpx>\n`;
}

/** Spots from a backup (our JSON, or a GPX file's waypoints). Untrusted text: every field is checked. */
export function parseBackup(text: string): { name: string; lat: number; lng: number; notes?: string }[] {
  const ok = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const t = text.trim();
  if (t.startsWith("{")) {
    const j = JSON.parse(t) as { spots?: unknown[] };
    return (j.spots ?? [])
      .map((x) => x as { name?: unknown; lat?: unknown; lng?: unknown; notes?: unknown })
      .filter((x) => typeof x.name === "string" && ok(Number(x.lat), Number(x.lng)))
      .map((x) => ({ name: String(x.name).slice(0, 80), lat: Number(x.lat), lng: Number(x.lng), notes: typeof x.notes === "string" ? x.notes.slice(0, 2000) : undefined }));
  }
  const out: { name: string; lat: number; lng: number }[] = [];
  const re = /<wpt[^>]*lat="(-?[\d.]+)"[^>]*lon="(-?[\d.]+)"[^>]*>([\s\S]*?)<\/wpt>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const name = (m[3].match(/<name>([\s\S]*?)<\/name>/)?.[1] ?? tt("نقطة")).replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim().slice(0, 80);
    if (ok(+m[1], +m[2])) out.push({ name, lat: +m[1], lng: +m[2] });
  }
  return out;
}
