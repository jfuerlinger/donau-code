import osmium, pyproj, shapely as s, json

from sources import cfg, raw, region

ox, oy, _ = cfg["origin"]
project = pyproj.Transformer.from_crs(4326, 31255, always_xy=True).transform
bbox = s.box(*cfg["bounds"])
geo = s.box(*cfg["bbox"]).buffer(0.002)
wk = osmium.geom.WKBFactory()
roads = []
buildings = []
green = []
water = []
tracks = []
trees = []


def path(shape):
    return [[round(x - ox, 1), round(oy - y, 1)] for x, y in shape.coords]


def parts(shape):
    if shape.is_empty:
        return
    if hasattr(shape, "geoms"):
        for g in shape.geoms:
            yield from parts(g)
    else:
        yield shape


clip = s.box(
    ox + cfg["bounds"][0],
    oy - cfg["bounds"][3],
    ox + cfg["bounds"][2],
    oy - cfg["bounds"][1],
)
for o in osmium.FileProcessor(str(raw / cfg["sourceFiles"]["osm"])).with_areas():
    a = o.tags
    if o.is_node():
        if a.get("natural") == "tree" and geo.contains(
            s.Point(o.location.lon, o.location.lat)
        ):
            x, y = project(o.location.lon, o.location.lat)
            trees.append([round(x - ox, 1), round(oy - y, 1)])
        continue
    if o.is_relation():
        continue
    if o.is_way():
        h = a.get("highway", "")
        tram = a.get("railway") in ("tram", "rail", "light_rail")
        if (
            not (h or tram)
            or a.get("tunnel") == "yes"
            or a.get("area") == "yes"
            or h in ("construction", "proposed", "platform")
        ):
            continue
        try:
            g = s.from_wkb(wk.create_linestring(o))
        except RuntimeError:
            continue
        if not geo.intersects(g):
            continue
        for line in parts(
            s.transform(g, project, interleaved=False).intersection(clip)
        ):
            if line.length < 0.5:
                continue
            pts = path(line)
            if tram:
                tracks.append(pts)
            if h:
                w = (
                    2
                    if h
                    in ("path", "steps", "footway", "cycleway", "track", "pedestrian")
                    else 4
                    if h in ("service", "living_street")
                    else 7
                )
                if h == "pedestrian":
                    w = 9
                try:
                    w = max(w, min(18, int(a.get("lanes", "0")) * 3.25))
                except ValueError:
                    pass
                if a.get("bridge") and w >= 6:
                    print("bridge", a.get("name"), pts[0], pts[-1])
                roads.append([w, int("bridge" in a), pts])
    elif o.is_area():
        b = a.get("building")
        wet = a.get("natural") == "water" or a.get("waterway") == "riverbank"
        if not (
            wet
            or b
            or a.get("landuse") in ("forest", "grass", "meadow", "recreation_ground")
            or a.get("leisure") in ("park", "garden", "pitch")
            or a.get("natural") == "wood"
        ):
            continue
        try:
            g = s.from_wkb(wk.create_multipolygon(o))
        except RuntimeError:
            continue
        if not geo.intersects(g):
            continue
        for poly in parts(
            s.make_valid(s.transform(g, project, interleaved=False)).intersection(clip)
        ):
            if poly.area < 3:
                continue
            pts = path(poly.exterior)[:-1]
            if b and b not in ("roof", "bridge", "construction"):
                try:
                    height = float(
                        a.get("height") or float(a.get("building:levels", "3")) * 3.3
                    )
                except ValueError:
                    height = 10
                buildings.append([o.orig_id(), b, round(height, 1), pts])
            elif wet:
                water.append(pts)
            elif not b:
                green.append(pts)
print(
    "totals",
    *[len(a) for a in [roads, green, tracks, water, buildings, trees]],
    sum(s.Polygon(p).area for p in water),
)
(raw / (region + ".json")).write_text(
    json.dumps(
        dict(
            roads=roads,
            green=green,
            tracks=tracks,
            water=water,
            buildings=buildings,
            trees=trees,
        )
    )
)
