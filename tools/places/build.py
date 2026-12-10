"""Coastal place names for the map search, from OpenStreetMap (ODbL) via Overpass.

Islands, reefs and shoals, capes, bays, beaches, marinas, slipways, harbours, piers,
breakwaters, lighthouses, fishing shops and towns around the Arabian Peninsula. Writes
mobile/src/data/places/gulf.json as rows [arabic name, english name, lat, lng, kind].
"""
import json, os, sys, time, urllib.parse, urllib.request

BBOX = "12,34,32,62"  # south, west, north, east
Q = f"""[out:json][timeout:900];
(
 nwr["place"~"^(island|islet|archipelago)$"]["name"]({BBOX});
 nwr["natural"~"^(reef|shoal|cape|bay|beach|peninsula|strait)$"]["name"]({BBOX});
 nwr["leisure"~"^(marina|slipway)$"]["name"]({BBOX});
 nwr["harbour"]["name"]({BBOX});
 nwr["man_made"~"^(pier|breakwater|lighthouse)$"]["name"]({BBOX});
 nwr["seamark:type"~"^(harbour|small_craft_facility)$"]["name"]({BBOX});
 nwr["shop"="fishing"]["name"]({BBOX});
 nwr["place"~"^(city|town|village|suburb)$"]["name"]({BBOX});
);
out center tags;"""
HOSTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]

KIND = [
    ("place", {"island": "جزيرة", "islet": "جزيرة", "archipelago": "جزر", "city": "مدينة", "town": "بلدة", "village": "قرية", "suburb": "منطقة"}),
    ("natural", {"reef": "شعاب", "shoal": "فشت", "cape": "رأس", "bay": "خليج", "beach": "شاطئ", "peninsula": "شبه جزيرة", "strait": "مضيق"}),
    ("leisure", {"marina": "مرسى", "slipway": "منزل قوارب"}),
    ("man_made", {"pier": "رصيف", "breakwater": "كاسر أمواج", "lighthouse": "منارة"}),
    ("shop", {"fishing": "محل أدوات صيد"}),
]

def kind(t):
    for k, m in KIND:
        if t.get(k) in m:
            return m[t[k]]
    if "harbour" in t or t.get("seamark:type") in ("harbour", "small_craft_facility"):
        return "ميناء"
    return ""

def main():
    data = None
    for i in range(6):
        url = HOSTS[i % 2]
        try:
            print("query", url, flush=True)
            req = urllib.request.Request(url, data=urllib.parse.urlencode({"data": Q}).encode(), headers={"User-Agent": "gulf-angler-places/1.0 (github.com/spaceexcelai/specter-angler-bh)"})
            with urllib.request.urlopen(req, timeout=1000) as r:
                data = json.load(r)
            break
        except Exception as e:
            print("retry", e, flush=True)
            time.sleep(60)
    if not data:
        sys.exit("overpass failed")
    rows, seen = [], set()
    for e in data["elements"]:
        t = e.get("tags", {})
        lat = e.get("lat") or e.get("center", {}).get("lat")
        lon = e.get("lon") or e.get("center", {}).get("lon")
        if lat is None:
            continue
        ar = t.get("name:ar") or (t["name"] if any("؀" <= c <= "ۿ" for c in t["name"]) else "")
        en = t.get("name:en") or (t["name"] if not ar or t["name"] != ar else "")
        if not ar and not en:
            continue
        k = kind(t)
        key = (ar, en, k, round(lat, 2), round(lon, 2))
        if key in seen:
            continue
        seen.add(key)
        rows.append([ar, en, round(lat, 5), round(lon, 5), k])
    rows = coastal(rows)
    os.makedirs("mobile/src/data/places", exist_ok=True)
    json.dump(rows, open("mobile/src/data/places/gulf.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print("rows", len(rows), os.path.getsize("mobile/src/data/places/gulf.json"))

INLAND_KINDS = {"قرية", "منطقة", "بلدة"}

def coastal(rows, km=12):
    """Villages, suburbs and towns only near the sea (close to a sea feature); the rest is inland noise."""
    cell = 0.25
    grid = {}
    for r in rows:
        if r[4] and r[4] not in INLAND_KINDS and r[4] != "مدينة":
            grid.setdefault((int(r[2] // cell), int(r[3] // cell)), []).append(r)
    d = km / 111
    out = []
    for r in rows:
        if r[4] not in INLAND_KINDS:
            out.append(r)
            continue
        gy, gx = int(r[2] // cell), int(r[3] // cell)
        near = any(abs(o[2] - r[2]) < d and abs(o[3] - r[3]) < d
                   for dy in (-1, 0, 1) for dx in (-1, 0, 1) for o in grid.get((gy + dy, gx + dx), []))
        if near:
            out.append(r)
    return out

def refilter(path="mobile/src/data/places/gulf.json"):
    rows = coastal(json.load(open(path)))
    json.dump(rows, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    print("rows", len(rows), os.path.getsize(path))

if __name__ == "__main__" and len(sys.argv) > 1 and sys.argv[1] == "--refilter":
    refilter()
    sys.exit()

if __name__ == "__main__":
    main()
