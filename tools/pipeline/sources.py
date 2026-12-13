import json, sys, math, requests, os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

region = (
    sys.argv[1]
    if __name__ == "__main__" and len(sys.argv) > 1
    else os.environ.get("CITY", "linz")
)
cfg = json.loads(Path("cities", region, "manifest.json").read_text(encoding="utf8"))
raw = Path("raw")
raw.mkdir(exist_ok=True)
src = cfg["sources"]


def download(pair):
    url, file = pair
    if file.exists():
        return
    with requests.get(url, timeout=150, stream=True) as r:
        r.raise_for_status()
        temp = file.with_suffix(".partial")
        with temp.open("wb") as out:
            for chunk in r.iter_content(512 * 1024):
                out.write(chunk)
        temp.replace(file)


def wmts(lon, lat):
    return (lon + 180) / 360 * 65536, (
        1 - math.asinh(math.tan(math.radians(lat))) / math.pi
    ) * 32768


west, south, east, north = cfg["bbox"]
x0, y0 = map(int, wmts(west, north))
x1, y1 = map(int, wmts(east, south))
if __name__ == "__main__":
    files = [
        (src["osm"], raw / cfg["sourceFiles"]["osm"]),
        (src["dgm"], raw / cfg["sourceFiles"]["dgm"]),
    ]
    for sheet in cfg["sheets"]:
        for q in range(1, 5):
            n = f"{sheet}{q}"
            files.append((src["city"] + f"M_{n}/M_{n}.gml", raw / f"{n}.gml"))
    for i in range(x0, x1 + 1):
        for j in range(y0, y1 + 1):
            files.append((src["ortho"] + f"16/{j}/{i}.jpeg", raw / f"{i}-{j}.jpg"))
    with ThreadPoolExecutor(4) as pool:
        for f in [pool.submit(download, p) for p in files]:
            f.result()

    import hashlib
    lock=json.loads(Path('tools/pipeline/sources.lock.json').read_text())
    for _,path in files:
        if path.name in lock:
            with path.open('rb') as f:
                checksum=hashlib.file_digest(f,'sha256').hexdigest()
            if lock[path.name]!=checksum:
                print('Datenstand weicht vom Release ab',path.name,checksum)
                if os.environ.get('STRICT_SOURCES')=='1':
                    raise ValueError(path.name)
