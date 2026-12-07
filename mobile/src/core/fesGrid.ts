// Gulf-wide tide constants from the FES2022 grid (cropped and quantised by tools/fes/gulf_extract.py).
// For a point we interpolate each constituent between the surrounding sea cells. Amplitude and phase
// are blended as a complex number (a·e^{iφ}) so phases near 0°/360° average correctly.

export type FesIndex = {
  grid: { lat0: number; lon0: number; dlat: number; dlon: number; nlat: number; nlon: number };
  constituents: string[];
  sea_runs: [start: number, length: number][];
};

export type Constituent = { name: string; amplitude: number; phase: number }; // metres, degrees (Greenwich lag)

/** FES file names → the names the tide predictor expects. */
const NAME_MAP: Record<string, string> = {
  EPS2: "EP2", LA2: "LAMBDA2", LAMBDA2: "LAMBDA2", MSQM: "MSQM", MTM: "MTM", MSF: "MSF",
  SA: "SA", SSA: "SSA", MF: "MF", MM: "MM",
};
export const predictorName = (fes: string) => NAME_MAP[fes.toUpperCase()] ?? fes.toUpperCase();

export class FesGrid {
  private cellOf = new Map<number, number>(); // grid cell number → record number
  constructor(private idx: FesIndex, private data: Int16Array) {
    let rec = 0;
    for (const [start, len] of idx.sea_runs) for (let c = start; c < start + len; c++) this.cellOf.set(c, rec++);
  }

  get bounds() {
    const g = this.idx.grid;
    return { lat0: g.lat0, lat1: g.lat0 + (g.nlat - 1) * g.dlat, lon0: g.lon0, lon1: g.lon0 + (g.nlon - 1) * g.dlon };
  }

  covers(lat: number, lng: number) {
    return this.constituentsAt(lat, lng) != null;
  }

  /** Constants for a point, or null if no sea cell lies within ~2 cells (inland or outside the box). */
  constituentsAt(lat: number, lng: number): Constituent[] | null {
    const g = this.idx.grid, nc = this.idx.constituents.length;
    const fi = (lat - g.lat0) / g.dlat, fj = (lng - g.lon0) / g.dlon;
    if (fi < -1 || fj < -1 || fi > g.nlat || fj > g.nlon) return null;
    const i0 = Math.floor(fi), j0 = Math.floor(fj);

    // Weighted sea cells: the 4 surrounding cells (bilinear), else the nearest sea cells in a 5×5 window
    // (spots on a breakwater often fall on a "land" cell of the 1/30° grid).
    let cells: { rec: number; w: number }[] = [];
    for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const i = i0 + di, j = j0 + dj;
      const rec = this.rec(i, j);
      if (rec == null) continue;
      const w = (1 - Math.abs(fi - i)) * (1 - Math.abs(fj - j));
      if (w > 0) cells.push({ rec, w });
    }
    if (!cells.length) {
      for (let i = i0 - 2; i <= i0 + 3; i++)
        for (let j = j0 - 2; j <= j0 + 3; j++) {
          const rec = this.rec(i, j);
          if (rec == null) continue;
          const d2 = (fi - i) ** 2 + (fj - j) ** 2;
          cells.push({ rec, w: 1 / (d2 + 1e-6) });
        }
      cells = cells.sort((a, b) => b.w - a.w).slice(0, 4);
    }
    if (!cells.length) return null;
    const wsum = cells.reduce((s, c) => s + c.w, 0);

    return this.idx.constituents.map((name, k) => {
      let re = 0, im = 0;
      for (const { rec, w } of cells) {
        const o = (rec * nc + k) * 2;
        const a = this.data[o] / 1000; // mm → m
        const ph = ((this.data[o + 1] / 50) * Math.PI) / 180;
        re += (w / wsum) * a * Math.cos(ph);
        im += (w / wsum) * a * Math.sin(ph);
      }
      const amplitude = Math.hypot(re, im);
      const phase = ((Math.atan2(im, re) * 180) / Math.PI + 360) % 360;
      return { name: predictorName(name), amplitude, phase };
    });
  }

  private rec(i: number, j: number) {
    const g = this.idx.grid;
    if (i < 0 || j < 0 || i >= g.nlat || j >= g.nlon) return undefined;
    return this.cellOf.get(i * g.nlon + j);
  }
}
