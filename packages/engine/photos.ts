import * as T from "three/webgpu";
import { load, type buildings } from "./geo";

type Shell = ReturnType<typeof buildings>;
type Layer = Record<number, Record<number, number[]>>;

// Each replacement uses triangles from the survey with corners snapped to
// the shell. Hide only their original faces, keeping collision and LOD intact.
async function apply(tile: Shell, path: string, alive: () => boolean) {
  const faces = await load<Layer>(path + ".bin");
  if (!alive()) return;
  const map = await new T.TextureLoader().loadAsync(path + ".webp");
  if (!alive()) {
    map.dispose();
    return;
  }
  try {
    const pos: number[] = [],
      uv: number[] = [],
      indices: number[] = [],
      hide = new Set<number>();
    let cursor = 0;
    for (const [row, face, start, end, front] of tile.ranges) {
      const patch = faces[row]?.[face];
      if (!patch) continue;
      if (patch.length % 15 !== 0 || !patch.length) throw Error(path);
      for (; cursor < start; cursor++) indices.push(cursor);
      cursor = end;
      if (front >= 0) hide.add(front);
      for (let i = 0; i < patch.length; i += 5) {
        pos.push(patch[i] / 10, patch[i + 2] / 10, patch[i + 1] / 10);
        uv.push(patch[i + 3] / 65535, patch[i + 4] / 65535);
      }
    }
    for (; cursor < tile.mesh.geometry.attributes.position.count; cursor++)
      indices.push(cursor);
    if (!pos.length) {
      map.dispose();
      return;
    }
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.92 }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    tile.mesh.geometry.setIndex(indices);
    const original = tile.fronts;
    tile.fronts = original.filter((_, i) => !hide.has(i));
    tile.mesh.add(mesh);
    return () => {
      tile.mesh.remove(mesh);
      tile.mesh.geometry.dispose();
      tile.mesh.geometry.setIndex(null);
      tile.fronts = original;
      geo.dispose();
      mesh.material.dispose();
      map.dispose();
    };
  } catch (e) {
    map.dispose();
    throw e;
  }
}

export function photos(
  id: string,
  loaded: Map<string, Shell>,
  distance: (k: string) => number,
) {
  const active = new Map<Shell, Awaited<ReturnType<typeof apply>>>();
  const pending = new Set<string>();
  const folder = "/" + id + "/photos/";
  let keys = new Set<string>(),
    revision = 0;
  function remove(tile: Shell) {
    const release = active.get(tile);
    active.delete(tile);
    if (release) {
      release();
      revision++;
    }
  }
  function refresh() {
    if (!keys.size) return;
    // Drop GPU atlases shortly after switching to distant silhouettes.
    for (const [key, tile] of loaded) if (distance(key) > 510) remove(tile);
    const candidates = [...loaded].filter(
      ([k, t]) =>
        keys.has(k) && distance(k) < 380 && !active.has(t) && !pending.has(k),
    );
    candidates.sort(([a], [b]) => distance(a) - distance(b));
    for (const [key, tile] of candidates.slice(0, 2 - pending.size)) {
      pending.add(key);
      active.set(tile, undefined);
      const alive = () => loaded.get(key) === tile && active.has(tile);
      apply(tile, folder + key, alive)
        .then((release) => {
          if (!release) return;
          active.set(tile, release);
          revision++;
          document.body.dataset.models = String(revision);
        })
        .catch(() => {
          /* The procedural shell remains visible offline. */
        })
        .finally(() => {
          pending.delete(key);
          refresh();
        });
    }
  }
  return {
    async start() {
      try {
        const res = await fetch(folder + "index.json");
        if (!res.ok) return;
        keys = new Set(Object.keys(await res.json()));
        refresh();
      } catch {
        /* Optional layer. */
      }
    },
    refresh,
    get revision() {
      return revision;
    },
    remove,
  };
}
