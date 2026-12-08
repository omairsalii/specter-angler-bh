"""Gulf depth layer from the GEBCO grid (public domain). Put the GEBCO netCDF for the box below in gebco.nc
(download.gebco.net, Bathymetry, NetCDF), or the script fetches GEBCO_2020 from NOAA CoastWatch ERDDAP.

Writes, under mobile/src/data/depth/:
  bands.geojson   filled depth bands (shallow -> deep), simplified
  contours.geojson  depth lines at 5, 10, 20, 30, 50 m
  grid.bin + grid.json  depth in whole metres (uint8, 0 = land) every 30 arc-seconds, for "depth here"
"""
import json, os, sys, urllib.request
import numpy as np
import netCDF4
import rasterio.features
from affine import Affine
from shapely.geometry import shape, mapping, LineString, MultiLineString
from shapely.ops import unary_union
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

S, N, W, E = 22.5, 30.6, 47.5, 60.0
OUT = "mobile/src/data/depth"
Q = f"GEBCO_2020.nc?elevation%5B({S}):1:({N})%5D%5B({W}):1:({E})%5D"
HOSTS = ["https://coastwatch.pfeg.noaa.gov/erddap/griddap/", "https://upwell.pfeg.noaa.gov/erddap/griddap/"]
URL = HOSTS[0] + Q
BANDS = [0, 2, 5, 10, 20, 30, 50, 80, 10000]  # depth in metres, band i = [BANDS[i], BANDS[i+1])
LINES = [5, 10, 20, 30, 50]

def main():
    os.makedirs(OUT, exist_ok=True)
    if not os.path.exists("gebco.nc"):
        print("downloading", URL, flush=True)
        import time
        for attempt in range(6):
            try:
                url = HOSTS[attempt % len(HOSTS)] + Q
                print("downloading", url, flush=True)
                req = urllib.request.Request(url, headers={"User-Agent": "gulf-angler-depth-builder/1.0 (github.com/omairsalii/specter-angler-bh)"})
                with urllib.request.urlopen(req, timeout=300) as r, open("gebco.nc", "wb") as f:
                    f.write(r.read())
                break
            except Exception as e:
                print("retry", attempt, e, flush=True)
                time.sleep(60 * (attempt + 1))
        else:
            sys.exit("download failed")
    ds = netCDF4.Dataset("gebco.nc")
    var = [v for v in ds.variables.values() if v.ndim == 2][0]
    lat = ds.variables["latitude" if "latitude" in ds.variables else "lat"][:].astype(float)
    lon = ds.variables["longitude" if "longitude" in ds.variables else "lon"][:].astype(float)
    z = np.asarray(var[:], dtype=float)
    if lat[0] > lat[-1]:
        lat, z = lat[::-1], z[::-1]
    print("grid", z.shape, lat[0], lat[-1], lon[0], lon[-1], flush=True)
    depth = np.where(z < 0, -z, 0.0)  # metres below sea level, 0 on land

    # Light smoothing so the bands are not pixel stairs (3x3 mean on sea cells).
    pad = np.pad(depth, 1, mode="edge")
    sm = sum(pad[1 + dy:1 + dy + depth.shape[0], 1 + dx:1 + dx + depth.shape[1]] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    sm = np.where(depth > 0, np.maximum(sm, 0.1), 0)

    dlat, dlon = lat[1] - lat[0], lon[1] - lon[0]
    # Raster rows go north -> south for rasterio.
    grid = sm[::-1]
    tr = Affine(dlon, 0, lon[0] - dlon / 2, 0, -dlat, lat[-1] + dlat / 2)
    cls = np.full(grid.shape, -1, dtype=np.int16)
    for i in range(len(BANDS) - 1):
        cls[(grid > 0) & (grid >= BANDS[i]) & (grid < BANDS[i + 1])] = i
    # Shoals that dry at low water (GEBCO elevation 0..+3 m): fasht and sandbanks. On real land
    # this band sits under the base map's land colour, so only the sea-side shoals stand out.
    zr = z[::-1]
    cls[(grid <= 0) & (zr >= 0) & (zr <= 3)] = 99
    feats = []
    dry = [shape(g) for g, v in rasterio.features.shapes(cls, mask=(cls == 99), transform=tr) if v == 99]
    if dry:
        u = unary_union(dry).simplify(0.003, preserve_topology=True)
        feats.append({"type": "Feature", "properties": {"b": -1, "from": -3, "to": 0}, "geometry": round_geom(mapping(u))})
    for i in range(len(BANDS) - 1):
        polys = [shape(g) for g, v in rasterio.features.shapes(cls, mask=(cls == i), transform=tr) if v == i]
        if not polys:
            continue
        u = unary_union(polys).simplify(0.004, preserve_topology=True)
        if u.is_empty:
            continue
        geom = mapping(u)
        feats.append({"type": "Feature", "properties": {"b": i, "from": BANDS[i], "to": BANDS[i + 1]}, "geometry": round_geom(geom)})
        print("band", i, len(polys), flush=True)
    dump(f"{OUT}/bands.geojson", feats)

    cs = plt.contour(lon, lat, sm, levels=LINES)
    lines = []
    for lev, segs in zip(cs.levels, cs.allsegs):
        parts = [LineString(s) for s in segs if len(s) > 8]
        if not parts:
            continue
        m = MultiLineString(parts).simplify(0.004)
        lines.append({"type": "Feature", "properties": {"d": int(lev), "label": f"{int(lev)} m"}, "geometry": round_geom(mapping(m))})
    dump(f"{OUT}/contours.geojson", lines)

    # 30 arc-second lookup grid (every second cell), whole metres, 0 = land.
    g = np.clip(np.round(depth[::2, ::2]), 0, 255).astype(np.uint8)
    g.tofile(f"{OUT}/grid.bin")
    json.dump({"s": float(lat[0]), "w": float(lon[0]), "dlat": float(dlat * 2), "dlon": float(dlon * 2),
               "rows": int(g.shape[0]), "cols": int(g.shape[1]), "source": "GEBCO Compilation Group (2026) GEBCO 2026 Grid (doi: 10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa)"},
              open(f"{OUT}/grid.json", "w"))
    for f in os.listdir(OUT):
        print(f, os.path.getsize(f"{OUT}/{f}"))

def round_geom(g):
    def r(c):
        if isinstance(c[0], (int, float)):
            return [round(c[0], 4), round(c[1], 4)]
        return [r(x) for x in c]
    return {"type": g["type"], "coordinates": r(g["coordinates"])}

def dump(path, feats):
    json.dump({"type": "FeatureCollection", "features": feats}, open(path, "w"), separators=(",", ":"))

if __name__ == "__main__":
    main()
