"""Extract FES2022b ocean-tide harmonic constants for the Arabian Gulf (and Gulf of Oman).

Runs in GitHub Actions with the AVISO+ login from repository secrets (AVISO_USER / AVISO_PASS).
It downloads one constituent at a time from the AVISO+ FTP, keeps only the Gulf box, and writes a
compact, value-added product for the app:

  mobile/src/data/fes-gulf/index.json   grid, constituent list, sea-cell index, attribution
  mobile/src/data/fes-gulf/consts.bin   int16 little-endian: per sea cell, per constituent: amp_mm, phase_deg*50

Licence: FES2022 heights are available for all uses including commercial (AVISO licence, Issue 20, s.2.1);
the original files are NOT redistributed, only this cropped, quantised derivative, with attribution (s.3.1).
"""
import ftplib, io, json, lzma, os, re, sys, tempfile, time
from pathlib import Path

import numpy as np
from netCDF4 import Dataset

HOST = "ftp-access.aviso.altimetry.fr"
CANDIDATE_DIRS = [
    "/auxiliary/tide_model/fes2022b/ocean_tide_extrapolated",
    "/auxiliary/tide_model/fes2022b/ocean_tide",
]
# Arabian Gulf + Strait of Hormuz + Gulf of Oman coast down to Muscat
LAT0, LAT1 = 22.5, 30.6
LON0, LON1 = 47.5, 60.0

OUT = Path(__file__).resolve().parents[2] / "mobile" / "src" / "data" / "fes-gulf"
OUT.mkdir(parents=True, exist_ok=True)
log = open(OUT / "extract-log.txt", "w")
def say(*a):
    print(*a); print(*a, file=log); log.flush()

user, pw = os.environ["AVISO_USER"], os.environ["AVISO_PASS"]
ftp = ftplib.FTP(HOST, timeout=900)
ftp.login(user, pw)
say("logged in")

folder, names = None, []
for d in CANDIDATE_DIRS:
    try:
        ftp.cwd(d)
        names = sorted(ftp.nlst())
        folder = d
        break
    except ftplib.error_perm as e:
        say("no access to", d, e)
if not folder:
    sys.exit("FES2022b folder not reachable")
say("folder", folder)
say("files", names)

files = [n for n in names if re.search(r"\.nc(\.xz|\.gz)?$", n) and not n.lower().startswith("mask")]

# Server-side subsetting through THREDDS/OPeNDAP: only the Gulf box travels over the network.
# Falls back to the full FTP download for a constituent if OPeNDAP is not available.
TDS = "https://tds.aviso.altimetry.fr/thredds/dodsC/dataset-auxiliary-fes-tide-model/fes2022b/" + folder.rsplit("/", 1)[1] + "/"
home = Path.home()
(home / ".netrc").write_text(f"machine tds.aviso.altimetry.fr login {user} password {pw}\n")
os.chmod(home / ".netrc", 0o600)
(home / ".dodsrc").write_text(f"HTTP.NETRC={home / '.netrc'}\nHTTP.COOKIEJAR={home / '.dods_cookies'}\n")

def crop(ds):
    latv, lonv = pick(ds, "lat"), pick(ds, "lon")
    av, pv = pick(ds, "amplitude", "amp"), pick(ds, "phase", "pha")
    lat, lon = ds[latv][:], ds[lonv][:]
    li = np.where((lat >= LAT0) & (lat <= LAT1))[0]
    lj = np.where((lon >= LON0) & (lon <= LON1))[0]
    a = ds[av][li.min():li.max() + 1, lj.min():lj.max() + 1]
    p = ds[pv][li.min():li.max() + 1, lj.min():lj.max() + 1]
    return lat, lon, li, lj, a, p, getattr(ds[av], "units", ""), [latv, lonv, av, pv]
grid = None
consts, amps, phases = [], [], []

def pick(ds, *keys):
    for v in ds.variables:
        lv = v.lower()
        if any(k in lv for k in keys):
            return v
    return None

for n in files:
    cname = re.split(r"[_.]", n)[0].upper()
    t0 = time.time()
    got = None
    try:
        ds = Dataset(TDS + re.sub(r"\.(xz|gz)$", "", n))
        got = crop(ds); ds.close(); how = "opendap"
    except Exception as e:
        say("opendap failed for", n, "->", repr(e)[:160])
    if got is None:
        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp) / n
            f2 = ftplib.FTP(HOST, timeout=900); f2.login(user, pw); f2.cwd(folder)
            with open(raw, "wb") as f:
                f2.retrbinary("RETR " + n, f.write, blocksize=1 << 20)
            f2.quit()
            nc = raw
            if n.endswith(".xz"):
                nc = Path(tmp) / n[:-3]
                with lzma.open(raw) as src, open(nc, "wb") as dst:
                    while chunk := src.read(1 << 24):
                        dst.write(chunk)
                raw.unlink()
            ds = Dataset(nc); got = crop(ds); ds.close(); how = "ftp"
    lat, lon, li, lj, a, p, units, varnames = got
    if grid is None:
        grid = dict(lat0=float(lat[li.min()]), lon0=float(lon[lj.min()]),
                    dlat=float(lat[1] - lat[0]), dlon=float(lon[1] - lon[0]),
                    nlat=int(len(li)), nlon=int(len(lj)), amp_units_in=units, variables=varnames)
        say("grid", grid)
    scale = 10.0 if units.strip().lower() in ("cm", "centimeters") else (1000.0 if units.strip().lower() in ("m", "meters") else 10.0)
    amps.append(np.ma.filled(np.ma.asarray(a).astype("f8"), np.nan) * scale)  # -> mm
    phases.append(np.ma.filled(np.ma.asarray(p).astype("f8"), np.nan))
    consts.append(cname)
    say("ok", cname, how, f"{time.time() - t0:.0f}s")

try:
    ftp.quit()
except Exception:
    pass
A = np.stack(amps)            # (nc, nlat, nlon) mm
P = np.stack(phases) % 360.0  # degrees
sea = np.isfinite(A).all(axis=0) & np.isfinite(P).all(axis=0)
idx = np.flatnonzero(sea.ravel())
say("sea cells", int(idx.size), "of", int(sea.size))

ampq = np.clip(np.rint(A.reshape(len(consts), -1)[:, idx]), 0, 32767).astype("<i2")
phq = np.rint(P.reshape(len(consts), -1)[:, idx] * 50).astype("<i2")
data = np.stack([ampq, phq], axis=-1).transpose(1, 0, 2)  # (cell, const, 2)
(OUT / "consts.bin").write_bytes(data.tobytes())

# Run-length encode the sea mask (cell numbers in row-major order) to keep index.json small.
runs, start, prev = [], None, None
for c in idx.tolist():
    if start is None: start = prev = c
    elif c == prev + 1: prev = c
    else: runs.append([start, prev - start + 1]); start = prev = c
if start is not None: runs.append([start, prev - start + 1])

json.dump({
    "product": "FES2022b ocean tide heights (cropped to the Gulf, quantised to 1 mm / 0.02 deg)",
    "source_folder": folder,
    "attribution": "FES2022 was produced by LEGOS, NOVELTIS and CLS Ocean and Climate Division; funded by CNES; distributed by AVISO+ (https://www.aviso.altimetry.fr). DOI 10.24400/527896/a01-2024.004. Modified: cropped and quantised. Licence: https://www.aviso.altimetry.fr/fileadmin/documents/data/License_Aviso.pdf",
    "grid": grid, "constituents": consts, "sea_runs": runs,
    "record": "int16 LE per cell per constituent: amplitude_mm, phase_deg_x50 (Greenwich lag)",
}, open(OUT / "index.json", "w"))
say("written", (OUT / "consts.bin").stat().st_size, "bytes")
