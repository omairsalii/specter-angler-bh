// What a finished trip adds up to: time, distance, how far out, speed, and what was caught.
import { kmBetween, type LatLng } from "./geo";
import { toNm, fmtDistance, fmtDuration } from "./nav";
import { trackKm } from "./track";

export type ReportTrack = { name: string; startedAt: number; endedAt?: number; maxKn?: number; points: LatLng[] };
export type ReportCatch = { at: number; fish: string; count: number; lure: string };

export type Report = {
  km: number;
  nm: number;
  mins: number;
  farKm: number;
  avgKn: number | null;
  maxKn: number | null;
  catches: ReportCatch[];
  caught: number;
};

export function tripReport(t: ReportTrack, log: ReportCatch[]): Report {
  const km = trackKm(t.points);
  const end = t.endedAt ?? t.startedAt;
  const mins = Math.max(0, (end - t.startedAt) / 60e3);
  const start = t.points[0];
  const farKm = start ? Math.max(0, ...t.points.map((p) => kmBetween(start, p))) : 0;
  const avgKn = mins >= 5 && km > 0.2 ? toNm(km) / (mins / 60) : null;
  // Catches logged during the trip or within two hours after it ended.
  const catches = log.filter((c) => c.at >= t.startedAt - 30 * 60e3 && c.at <= end + 2 * 36e5);
  return {
    km,
    nm: toNm(km),
    mins,
    farKm,
    avgKn: avgKn != null ? +avgKn.toFixed(1) : null,
    maxKn: t.maxKn != null && t.maxKn > 0.5 ? +t.maxKn.toFixed(1) : null,
    catches,
    caught: catches.reduce((n, c) => n + (c.fish ? c.count : 0), 0),
  };
}

const D = new Intl.DateTimeFormat("ar-BH-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });

export function reportText(t: ReportTrack, r: Report, fishName: (id: string) => string): string {
  const lines = [
    `تقرير رحلة: ${t.name}`,
    D.format(new Date(t.startedAt)),
    `المدة: ${fmtDuration(r.mins)}`,
    `المسافة: ${fmtDistance(r.km)} (${r.nm.toFixed(1)} ميل بحري)`,
    `أبعد نقطة عن البداية: ${fmtDistance(r.farKm)}`,
  ];
  if (r.avgKn != null) lines.push(`متوسط السرعة: ${r.avgKn} عقدة${r.maxKn != null ? `، وأعلاها ${r.maxKn}` : ""}`);
  lines.push(
    r.caught
      ? `الصيد: ${r.catches.filter((c) => c.fish).map((c) => `${fishName(c.fish)} × ${c.count}`).join("، ")}`
      : "الصيد: لم يسجل صيد في هذه الرحلة",
  );
  return lines.join("\n");
}
