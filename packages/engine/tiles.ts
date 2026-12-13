import * as T from "three/webgpu";
import { load, buildings, facades, type Land, type Model } from "./geo";
export function stream(
  root: T.Group,
  land: Land,
  id: string,
  skip = (x: number, z: number) => false,
) {
  const mat = facades(),
    loaded = new Map<string, ReturnType<typeof buildings>>(),
    pending = new Map<string, Promise<void>>();
  let last = "";
  function update(x: number, z: number) {
    const center = [Math.floor(x / 75), Math.floor(z / 75)].join();
    if (center === last) return;
    last = center;
    const distance = (k: string) => {
      const [i, j] = k.split("_").map(Number);
      return Math.hypot(i * 250 + 125 - x, j * 250 + 125 - z);
    };
    for (const [k, obj] of loaded)
      if (distance(k) > 750) {
        root.remove(obj.mesh);
        obj.mesh.geometry.dispose();
        loaded.delete(k);
      }
    for (const k of land.data.tiles
      .filter((k) => distance(k) < 605)
      .sort((a, b) => distance(a) - distance(b))) {
      if (pending.has(k) || loaded.has(k)) continue;
      pending.set(
        k,
        load<Model[]>("/" + id + "/" + k + ".bin").then(async (data) => {
          const obj = buildings(data, land, mat, skip);
          loaded.set(k, obj);
          root.add(obj.mesh);
          pending.delete(k);
        }),
      );
    }
  }
  return { update, loaded, pending };
}
