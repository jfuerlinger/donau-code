from sources import *
import numpy as np, shapely as s, pyproj, gzip
from elevation import terrain_grid
from lxml import etree
from PIL import Image
from collections import defaultdict

out = Path(os.environ.get("OUTPUT", "public"), region)
out.mkdir(parents=True, exist_ok=True)
ox, oy, base = cfg["origin"]
l, t, r, b = cfg["bounds"]
data = json.loads((raw / (region + ".json")).read_text())
buildings = data.pop("buildings")


def pack(file, obj):
    file.write_bytes(
        gzip.compress(
            json.dumps(obj, separators=(",", ":"), allow_nan=False).encode(), mtime=0
        )
    )


def terrain():
    pack(out / "relief.bin", terrain_grid(cfg, data))
    mosaic = Image.new("RGB", (256 * (x1 - x0 + 1), 256 * (y1 - y0 + 1)))
    for i in range(x0, x1 + 1):
        for j in range(y0, y1 + 1):
            mosaic.paste(
                Image.open(raw / f"{i}-{j}.jpg"), ((i - x0) * 256, (j - y0) * 256)
            )
    proj = pyproj.Transformer.from_crs(31255, 4326, always_xy=True)
    corners = []
    for dx, dz in [(l, t), (l, b), (r, b), (r, t)]:
        u, v = wmts(*proj.transform(ox + dx, oy - dz))
        corners.extend([(u - x0) * 256, (v - y0) * 256])
    mosaic.transform(
        (r - l, b - t), Image.Transform.QUAD, corners, Image.Resampling.BILINEAR
    ).save(out / "ground.webp", quality=84)
    pack(out / "map.bin", data)


def city():
    tiles = defaultdict(list)
    shapes = []
    records = []
    for file in sorted(raw.glob("*.gml")):
        if int(file.stem[:-1]) not in cfg["sheets"]:
            continue
        print(file.stem, flush=True)
        for _, unit in etree.iterparse(
            str(file), tag="{*}Building", events=["end"], collect_ids=False
        ):
            label = next(iter(unit.attrib.values()), "").lower()
            if "bruecke" in label and "str" not in label:
                unit.clear()
                continue
            walls = []
            roofs = []
            ground = []
            for a in unit.iterfind(".//{*}exterior/{*}LinearRing/{*}posList"):
                coords = np.array(a.text.split(), dtype=float).reshape(-1, 3)[:-1]
                if len(coords) < 3:
                    continue
                v = np.rint((coords - [ox, oy, base]) * [10, -10, 10]).astype(int)
                tag = (
                    a.getparent()
                    .getparent()
                    .getparent()
                    .getparent()
                    .getparent()
                    .getparent()
                    .getparent()
                    .tag.split("}")[-1]
                )
                if tag == "GroundSurface":
                    ground.append(v[:, :2].tolist())
                elif tag == "RoofSurface":
                    roofs.append(v.tolist())
                elif tag == "WallSurface":
                    walls.append(v.tolist())
            unit.clear()
            if not walls or not roofs:
                continue
            if not ground:
                ground = [[[x, z] for x, z, y in f] for f in roofs]
            shape = max((s.Polygon(p) for p in ground), key=lambda p: p.area)
            x, z = shape.centroid.coords[0]
            x /= 10
            z /= 10
            if not (l - 30 < x < r + 30 and t - 30 < z < b + 30):
                continue
            shapes.append(shape)
            records.append([x, z, ground, walls, roofs])
    print("CityGML", len(records))
    assert records
    index = s.STRtree(shapes)
    uses = {}
    extras = 0
    for id, use, height, p in buildings:
        poly = s.Polygon(np.array(p) * 10).buffer(0)
        if poly.is_empty:
            continue
        matches = index.query(poly, predicate="intersects")
        for i in matches:
            if poly.contains(shapes[i].centroid):
                uses[i] = use
        if not len(matches) or not any(
            shapes[i].intersects(poly.representative_point())
            or poly.contains(shapes[i].centroid)
            for i in matches
        ):
            x, z = poly.centroid.coords[0]
            tiles[f"{int(x // 2500)}_{int(z // 2500)}"].append([use, p, height])
            extras += 1
    for i, (x, z, ground, walls, roofs) in enumerate(records):
        key = f"{int(x // 250)}_{int(z // 250)}"
        tiles[key].append([uses.get(i, "yes"), ground, walls, roofs])
    print("OSM", extras)
    for k, v in tiles.items():
        pack(out / (k + ".bin"), v)
    data["tiles"] = sorted(tiles)
    pack(out / "map.bin", data)


if __name__ == "__main__":
    terrain()
    city()
