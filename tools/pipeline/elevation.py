"""Resample bare earth separately from the playable surface."""

import numpy as np
from pathlib import Path
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import reproject, Resampling
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon


def survey(cfg, step=5):
    ox, oy, base = cfg["origin"]
    l, t, r, b = cfg["bounds"]
    shape = ((b - t) // step + 1, (r - l) // step + 1)
    target = from_origin(ox + l - step / 2, oy - t + step / 2, step, step)
    grid = np.full(shape, np.nan, dtype="float32")
    source = cfg.get("elevation", {}).get("file")
    paths = (
        [str(Path("raw", source))]
        if source
        else [
            "zip://raw/"
            + cfg["sourceFiles"]["dgm"]
            + "!G-T"
            + str(n)[:4]
            + "-"
            + str(n)[4:]
            + ".tif"
            for n in cfg["sheets"] + cfg.get("extraTerrainSheets", [])
        ]
    )
    for path in paths:
        with rasterio.open(path) as f:
            if source and not f.crs:
                raise ValueError("GeoTIFF CRS")
            reproject(
                rasterio.band(f, 1),
                grid,
                src_crs=f.crs or "EPSG:31255",
                dst_crs="EPSG:31255",
                dst_transform=target,
                dst_nodata=np.nan,
                init_dest_nodata=False,
                resampling=Resampling.bilinear if source else Resampling.average,
            )
    if not np.isfinite(grid).all() or grid.min() < -500:
        raise ValueError(
            f"Incomplete elevation coverage: {np.isnan(grid).sum()} missing cells, minimum {np.nanmin(grid)}"
        )
    return grid


def terrain_grid(cfg, data, step=5):
    l, t, r, b = cfg["bounds"]
    base = cfg["origin"][2]
    grid = survey(cfg, step)
    print(
        "Gelände",
        cfg["id"],
        grid.shape,
        np.percentile(grid, [0, 1, 50, 99, 100]),
        flush=True,
    )
    transform = from_origin(l - step / 2, -t + step / 2, step, step)

    def mask(items):
        if not items:
            return np.zeros(grid.shape, bool)
        return rasterize(
            items, out_shape=grid.shape, transform=transform, dtype="uint8"
        ).astype(bool)

    water = mask([Polygon([(x, -z) for x, z in pts]) for pts in data["water"]])
    roads = []
    for w, bridge, p in data["roads"]:
        if not bridge:
            continue
        line = LineString([(x, -z) for x, z in p])
        if line.length >= 15:
            roads.append(line.buffer(w / 2 + 9))
    deck = mask(roads)
    h = gaussian_filter(grid - base, 5 / step)
    # The single driving surface does not model depressed tunnels below the river.
    h = np.maximum(h, 0)
    h[water] = -2
    h[deck] = np.maximum(h[deck], 11)
    data["heights"] = np.round(gaussian_filter(h.astype(float), 5 / step), 2).tolist()
    return np.rint(grid * 10).astype(int).tolist()
