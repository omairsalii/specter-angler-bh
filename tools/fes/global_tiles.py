"""World coastal tide packs from FES2022b (heights), for the app's tide predictions anywhere.

Same AVISO source and licence as gulf_extract.py (heights may be used commercially; originals are
not redistributed, only this subset: quantised, coastal cells only, cut into tiles).

  one <file>   download one constituent, keep sea cells within ~60 km of land on a 1/15 deg grid,
               save crops-global/<NAME>.npz (cell numbers, amplitude mm, phase x50)
  merge        write tiles/<lat>_<lon>.bin, one per 10 x 10 deg tile that has coast:
               uint32 LE json length | json (FesIndex for the tile window) | int16 LE records
               and tiles/manifest.json (tile names, sizes, cells)
"""
import json, lzma, os, re, struct, sys, tempfile, time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gulf_extract import ftp, pick  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CROPS = ROOT / "crops-global"
TILES = ROOT / "tiles"
STRIDE = 2          # 1/30 deg -> 1/15 deg (~7 km)
REACH = 8           # cells from land to keep (~60 km)
TILE = 10           # degrees


def cmd_one(name):
    from netCDF4 import Dataset
    from scipy import ndimage
    t0 = time.time()
    CROPS.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp) / name
        f = ftp()
        with open(raw, "wb") as out:
            f.retrbinary("RETR " + name, out.write, blocksize=1 << 20)
        f.quit()
        nc = raw
        if name.endswith(".xz"):
            nc = Path(tmp) / name[:-3]
            with lzma.open(raw) as src, open(nc, "wb") as dst:
                while chunk := src.read(1 << 24):
                    dst.write(chunk)
            raw.unlink()
        ds = Dataset(nc)
        latv, lonv, av, pv = pick(ds, "lat"), pick(ds, "lon"), pick(ds, "amplitude", "amp"), pick(ds, "phase", "pha")
        lat, lon = ds[latv][::STRIDE].astype("f8"), ds[lonv][::STRIDE].astype("f8")
        units = str(getattr(ds[av], "units", "cm")).strip().lower()
        a = np.ma.filled(np.ma.asarray(ds[av][::STRIDE, ::STRIDE]).astype("f4"), np.nan)
        p = np.ma.filled(np.ma.asarray(ds[pv][::STRIDE, ::STRIDE]).astype("f4"), np.nan)
        ds.close()
    scale = 1000.0 if units in ("m", "meter", "meters", "metre", "metres") else 10.0
    sea = np.isfinite(a) & np.isfinite(p)
    coast = sea & ndimage.binary_dilation(~sea, iterations=REACH)
    idx = np.flatnonzero(coast.ravel()).astype("<i4")
    cname = re.split(r"[_.]", name)[0].upper()
    np.savez_compressed(
        CROPS / f"{cname}.npz", idx=idx,
        amp=np.clip(np.rint(a.ravel()[idx] * scale), 0, 32767).astype("<i2"),
        ph=np.rint((p.ravel()[idx] % 360.0) * 50).astype("<i2"),
        shape=np.array(a.shape), lat0=lat[0], lon0=lon[0], dlat=lat[1] - lat[0], dlon=lon[1] - lon[0])
    print(f"{cname}: {idx.size} coastal cells, {time.time() - t0:.0f}s")


def cmd_merge():
    files = sorted(CROPS.glob("*.npz"))
    if not files:
        sys.exit("no crops")
    zs = [np.load(f) for f in files]
    consts = [f.stem for f in files]
    common = zs[0]["idx"]
    for z in zs[1:]:
        common = np.intersect1d(common, z["idx"], assume_unique=True)
    g0 = zs[0]
    nlat, nlon = (int(x) for x in g0["shape"])
    lat0, lon0, dlat, dlon = (float(g0[k]) for k in ("lat0", "lon0", "dlat", "dlon"))
    # records [cell, const, (amp, ph)] for the common cells
    rec = np.empty((common.size, len(consts), 2), dtype="<i2")
    for k, z in enumerate(zs):
        pos = np.searchsorted(z["idx"], common)
        rec[:, k, 0] = z["amp"][pos]
        rec[:, k, 1] = z["ph"][pos]
    ci, cj = np.divmod(common, nlon)
    clat, clon = lat0 + ci * dlat, lon0 + cj * dlon
    clon = ((clon + 180) % 360) - 180  # FES runs 0..360
    TILES.mkdir(exist_ok=True)
    attribution = ("FES2022 was produced by LEGOS, NOVELTIS and CLS Ocean and Climate Division; the project was funded by CNES. "
                   "Distributed by AVISO+ with support from CNES (https://www.aviso.altimetry.fr). DOI 10.24400/527896/a01-2024.004. "
                   "Modified: coastal cells only, quantised, tiled. Licence: https://www.aviso.altimetry.fr/fileadmin/documents/data/License_Aviso.pdf")
    manifest = {"version": 1, "tile_deg": TILE, "grid_deg": abs(dlat), "constituents": consts, "attribution": attribution, "tiles": {}}
    ty, tx = np.floor(clat / TILE).astype(int) * TILE, np.floor(clon / TILE).astype(int) * TILE
    for (y, x) in sorted(set(zip(ty.tolist(), tx.tolist()))):
        m = (ty == y) & (tx == x)
        # tile window on the 1/15 grid, south-west first
        tdl = abs(dlat)
        ti = np.rint((clat[m] - y) / tdl).astype(int)
        tj = np.rint((clon[m] - x) / tdl).astype(int)
        n = int(round(TILE / tdl)) + 1
        cells = ti * n + tj
        order = np.argsort(cells)
        cells, data = cells[order], rec[m][order]
        runs, start, prev = [], None, None
        for c in cells.tolist():
            if start is None: start = prev = c
            elif c == prev + 1: prev = c
            else: runs.append([start, prev - start + 1]); start = prev = c
        if start is not None: runs.append([start, prev - start + 1])
        head = json.dumps({"grid": {"lat0": y, "lon0": x, "dlat": tdl, "dlon": tdl, "nlat": n, "nlon": n},
                           "constituents": consts, "sea_runs": runs}, separators=(",", ":")).encode()
        name = f"{y}_{x}"
        body = struct.pack("<I", len(head)) + head + data.tobytes()
        (TILES / f"{name}.bin").write_bytes(body)
        manifest["tiles"][name] = {"cells": int(m.sum()), "bytes": len(body)}
    json.dump(manifest, open(TILES / "manifest.json", "w"), separators=(",", ":"))
    tot = sum(t["bytes"] for t in manifest["tiles"].values())
    print(f"{len(manifest['tiles'])} tiles, {common.size} cells, {tot / 1e6:.1f} MB")


if __name__ == "__main__":
    {"one": lambda: cmd_one(sys.argv[2]), "merge": cmd_merge}[sys.argv[1]]()
