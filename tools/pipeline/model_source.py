"""Public, versioned Cesium 3D Tiles. Cache raw data outside the repository."""

import hashlib
import json
import math
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import threading

LOCK = json.loads(Path(__file__).with_name("models.lock.json").read_text())

local = threading.local()


def fetch(base, folder, path):
    if not path or not urljoin(base, path).startswith(base) or ".." in path:
        raise ValueError(path)
    f = folder / path
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        if not hasattr(local, "client"):
            local.client = requests.Session()
            local.client.mount(
                "https://",
                HTTPAdapter(
                    max_retries=Retry(
                        total=3, backoff_factor=1, status_forcelist=[429, 502, 503, 504]
                    )
                ),
            )
        r = local.client.get(urljoin(base, path), timeout=90)
        r.raise_for_status()
        temp = f.with_suffix(".partial")
        temp.write_bytes(r.content)
        temp.replace(f)
    key = f.relative_to(folder.parent.parent).as_posix()
    if key in LOCK or os.environ.get("STRICT_SOURCES") == "1":
        with f.open("rb") as src:
            if hashlib.file_digest(src, "sha256").hexdigest() != LOCK.get(key):
                if os.environ.get("STRICT_SOURCES") == "1":
                    raise ValueError(key)
                print("Datenstand weicht vom Release ab", key)
    return f


def intersects(box, bbox):
    a, b, c, d = map(math.degrees, box[:4])
    w, s, e, n = bbox
    return c >= w and a <= e and d >= s and b <= n


def leaves(base, folder, bbox):
    def visit(path):
        root = json.loads(fetch(base, folder, path).read_bytes())["root"]

        def walk(node):
            if not intersects(node["boundingVolume"]["region"], bbox):
                return
            if "content" in node:
                uri = urljoin(path, node["content"]["uri"])
                if uri.endswith(".json"):
                    yield from visit(uri)
                elif not node.get("children") or node["refine"] == "ADD":
                    yield uri
            for child in node.get("children", []):
                yield from walk(child)

        yield from walk(root)

    return sorted(set(visit("tileset.json")))


def files(cfg, cache):
    layers = cfg["modelLayers"]
    ox, oy, _ = cfg["origin"]
    l, t, r, b = cfg["bounds"]
    from pyproj import Transformer

    proj = Transformer.from_crs(layers["crs"], 4326, always_xy=True)
    bbox = proj.transform_bounds(ox + l, oy - b, ox + r, oy - t)
    for i, base in enumerate(layers["urls"]):
        folder = cache / str(i)
        names = leaves(base, folder, bbox)
        print("Layer", i, len(names), "tiles", flush=True)
        with ThreadPoolExecutor(3) as pool:
            for file in pool.map(lambda name: fetch(base, folder, name), names):
                yield i, file


if __name__ == "__main__":
    cfg = json.loads(
        Path("cities", os.environ.get("CITY", "linz"), "manifest.json").read_text()
    )
    for i, file in files(cfg, Path("raw", cfg["modelLayers"]["group"])):
        print(i, file, file.stat().st_size, flush=True)
