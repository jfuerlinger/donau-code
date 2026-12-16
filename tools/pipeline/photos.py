"""Align textured city triangles with the playable CityGML shell."""

from collections import defaultdict
from functools import lru_cache
import gzip, io, json, os, struct, subprocess, math
from pathlib import Path
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.spatial import cKDTree
from model_source import files


def glb(f):
    # Skip batch metadata. These layers use tightly packed GLB accessors.
    b = f.read_bytes()
    if b[:4] != b"b3dm":
        raise ValueError(f)
    start = 28 + sum(struct.unpack_from("<4I", b, 12))
    if b[start : start + 4] != b"glTF" or b[start + 16 : start + 20] != b"JSON":
        raise ValueError(f)
    ln = struct.unpack_from("<I", b, start + 12)[0]
    g = json.loads(b[start + 20 : start + 20 + ln])
    buf = memoryview(b)[start + 28 + ln :]

    def view(i):
        v = g["bufferViews"][i]
        p = v.get("byteOffset", 0)
        return buf[p : p + v["byteLength"]]

    def acc(i):
        v = g["accessors"][i]
        n = {"SCALAR": 1, "VEC3": 3, "VEC2": 2}[v["type"]]
        dtype = np.dtype(
            {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[v["componentType"]]
        )
        stride = g["bufferViews"][v["bufferView"]].get("byteStride", n * dtype.itemsize)
        return np.ndarray(
            (v["count"], n),
            dtype=dtype,
            buffer=view(v["bufferView"]),
            offset=v.get("byteOffset", 0),
            strides=(stride, dtype.itemsize),
        )

    def im(i):
        return Image.open(io.BytesIO(view(g["images"][i]["bufferView"])))

    return g, acc, im


def custom(rec, areas):
    # Same centroid and rotated half extents as the playable buildings.
    if not areas:
        return False
    x, z = np.mean(rec[1][0], axis=0) / 10
    for a, b, yaw, w, d in areas:
        c, s = math.cos(yaw), math.sin(yaw)
        if abs((x - a) * c - (z - b) * s) < w and abs((x - a) * s + (z - b) * c) < d:
            return True
    return False


def index_faces(city, areas):
    points = {}
    incident = []
    faces = []
    with subprocess.Popen(
        ["node", "tools/pipeline/read_models.mjs", city], stdout=subprocess.PIPE
    ) as proc:
        for line in proc.stdout:
            key, rows = json.loads(line)
            for row, rec in enumerate(rows):
                if len(rec) != 4 or custom(rec, areas):
                    continue
                for j, face in enumerate(rec[2] + rec[3]):
                    if len(face) < 3:
                        continue
                    for v in face:
                        n = points.setdefault(tuple(v), len(points))
                        if n == len(incident):
                            incident.append(set())
                        incident[n].add(len(faces))
                    faces.append((key, row, j, j < len(rec[2]), face))
    if proc.returncode:
        raise RuntimeError("City data")
    return cKDTree(np.array(list(points)) / 10), incident, faces


def match(city, cfg, paths):
    tree, incident, faces = index_faces(city, cfg["modelLayers"].get("custom", []))
    tr = Transformer.from_crs(4978, cfg["modelLayers"]["crs"], always_xy=True)
    found = defaultdict(list)
    for layer, f in paths:
        g, acc, im = glb(f)
        node = next(n for n in g["nodes"] if "mesh" in n)
        matrix = np.array(node["matrix"]).reshape(4, 4)
        for p in g["meshes"][node["mesh"]]["primitives"]:
            a = p["attributes"]
            if "TEXCOORD_0" not in a:
                continue
            t = g["materials"][p["material"]]["pbrMetallicRoughness"][
                "baseColorTexture"
            ]["index"]
            src = g["textures"][t]["source"]
            uv = acc(a["TEXCOORD_0"])
            idx = acc(p["indices"]).reshape(-1, 3)
            v = acc(a["POSITION"]) @ matrix[:3, :3] + matrix[3, :3]
            xyz = (np.array(tr.transform(*v.T)).T - cfg["origin"]) * [1, -1, 1]
            dist, ix = tree.query(xyz, distance_upper_bound=0.105)
            valid = np.isfinite(dist) & (uv.min(1) >= -0.001) & (uv.max(1) <= 1.001)
            for tri in idx[valid[idx].all(1)]:
                ia, ib, ic = ix[tri]
                hit = incident[ia] & incident[ib] & incident[ic]
                if len(hit) != 1:
                    continue
                face = next(iter(hit))
                if layer == 1 and faces[face][3]:
                    continue
                found[face].append(((f, src), tree.data[ix[tri]], uv[tri]))
    out = defaultdict(list)
    for n, parts in sorted(found.items()):
        key, row, j, wall, face = faces[n]
        if len(set(p[0] for p in parts)) != 1:
            continue
        pos = np.array([p[1] for p in parts])
        coords = np.array(face) / 10
        normal = np.cross(coords, np.roll(coords, -1, axis=0)).sum(0)
        area = np.linalg.norm(normal)
        measured = np.linalg.norm(
            np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1
        ).sum()
        # Reject incomplete matches, holes and duplicate coverage.
        if area < 0.2 or abs(area - measured) > area * 0.015:
            continue
        uv = np.array([p[2] for p in parts]).clip(0, 1)
        out[key].append((row, j, wall, parts[0][0], pos, uv))
    return out


@lru_cache(3)
def images(f):
    return glb(f)[2]


@lru_cache(10)
def image(src):
    f, i = src
    return images(f)(i).convert("RGB")


def crop(src, uv, wall, pos):
    f, i = src
    size = np.array(images(f)(i).size)
    lo = np.floor(uv.min((0, 1)) * size).astype(int)
    hi = np.ceil(uv.max((0, 1)) * size).astype(int)
    span = hi - lo
    if span.min() < 1:
        return
    # Reserve most of the local atlas for vertical surfaces.
    vec = pos.reshape(-1, 3)
    scale = min(
        1.0, (18 if wall else 3.2) * np.linalg.norm(np.ptp(vec, axis=0)) / max(span)
    )
    return (
        *np.maximum(np.rint(span * scale), 3).astype(int),
        (*lo, *hi),
        (uv * size - lo) / span,
    )


def layout(patches):
    area = sum((w + 6) * (h + 6) for w, h, *_ in patches)
    width = min(
        3072,
        max(
            128,
            int(np.ceil(max(np.sqrt(area), max(p[0] for p in patches) + 6) / 32)) * 32,
        ),
    )
    scale = min(1.0, width / np.sqrt(area))
    while True:
        row = 0
        x = y = 0
        rects = []
        for w, h, *_ in patches:
            w, h = max(2, round(w * scale)), max(2, round(h * scale))
            if x + w + 6 > width:
                y += row
                x = row = 0
            x += 3
            rects.append((x, y + 3, w, h))
            row = max(row, h + 6)
            x += w + 3
        if y + row <= 3072 and max(x + w + 3 for x, _, w, _ in rects) <= width:
            return rects, (width, y + row)
        scale *= 0.9
        if scale < 0.02:
            raise ValueError("atlas overflow")


def export(city, out):
    dst = Path("public", city, "photos")
    dst.mkdir(parents=True, exist_ok=True)
    index = {}
    stats = [set(), set()]
    for key, rs in out.items():
        patches = []
        for row, j, wall, src, pos, uv in sorted(rs, key=lambda r: r[3]):
            part = crop(src, uv, wall, pos)
            if part:
                patches.append((*part, src, row, j, wall, pos))
        if not patches:
            continue
        patches.sort(key=lambda p: -p[1])
        rects, size = layout(patches)
        atlas = Image.new("RGB", size)
        records = defaultdict(dict)
        for rect, patch in sorted(zip(rects, patches), key=lambda p: p[1][4]):
            x, y, w, h = rect
            _, _, bounds, uv, src, row, j, wall, pos = patch
            piece = image(src).crop(bounds).resize((w, h), Image.Resampling.LANCZOS)
            atlas.paste(
                Image.fromarray(
                    np.pad(np.array(piece), ((3, 3), (3, 3), (0, 0)), mode="edge")
                ),
                (x - 3, y - 3),
            )
            coords = np.rint(pos * 10)
            loc = np.rint((uv * [w, h] + [x, y]) / size * 65535)
            records[row][j] = (
                np.concatenate([coords, loc], axis=-1).astype(int).flatten().tolist()
            )
            stats[int(wall)].add((key, row))
        atlas.save(dst / (key + ".webp"), quality=83, method=4)
        blob = json.dumps(records, separators=(",", ":")).encode()
        (dst / (key + ".bin")).write_bytes(gzip.compress(blob, mtime=0))
        index[key] = [
            len(records),
            sum(len(f) for f in records.values()),
            sum(int(p[7]) for p in patches),
        ]
    (dst / "index.json").write_text(json.dumps(index, sort_keys=True, indent=2) + "\n")
    print(
        city,
        len(index),
        np.sum(list(index.values()), axis=0),
        [len(s) for s in stats],
        len(stats[0] | stats[1]),
        flush=True,
    )


if __name__ == "__main__":
    city = os.environ.get("CITY", "linz")
    cfg = json.loads(Path("cities", city, "manifest.json").read_text())
    if "modelLayers" in cfg:
        cache = Path("raw", cfg["modelLayers"]["group"])
        paths = list(files(cfg, cache))
        export(city, match(city, cfg, paths))
