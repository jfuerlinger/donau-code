import * as T from "three/webgpu";
import { load, buildings, facades, type Land, type Model } from "./geo";
import { photos } from "./photos";
export function stream(
  root: T.Group,
  land: Land,
  id: string,
  renderer: T.WebGPURenderer,
  hasPhotos: boolean,
  skip = (x: number, z: number) => false,
) {
  const initial = facades();
  let mat: T.Material = initial;
  const loaded = new Map<string, ReturnType<typeof buildings>>(),
    pending = new Map<string, Promise<void>>();
  void import("three/addons/loaders/KTX2Loader.js")
    .then(async ({ KTX2Loader }) => {
      const loader = new KTX2Loader().detectSupport(renderer);
      try {
        const tex = await loader.loadAsync("/window.ktx2");
        tex.wrapS = tex.wrapT = T.RepeatWrapping;
        tex.colorSpace = T.SRGBColorSpace;
        if (mat !== initial) {
          tex.dispose();
          return;
        }
        initial.map?.dispose();
        initial.map = tex;
        initial.needsUpdate = true;
        document.body.dataset.facade = "ktx2";
      } finally {
        loader.dispose();
      }
    })
    .catch(() => {
      /* Canvas facade remains available without the transcoder. */
    });
  let last = "",
    currentX = 0,
    currentZ = 0;
  const distance = (k: string) => {
    const [i, j] = k.split("_").map(Number);
    return Math.hypot(i * 250 + 125 - currentX, j * 250 + 125 - currentZ);
  };
  const layer = photos(id, loaded, distance);
  function update(x: number, z: number) {
    const center = [Math.floor(x / 75), Math.floor(z / 75)].join();
    if (center === last) return;
    last = center;
    currentX = x;
    currentZ = z;
    for (const [k, obj] of loaded)
      if (distance(k) > 750) {
        layer.remove(obj);
        root.remove(obj.mesh, obj.lod);
        obj.mesh.geometry.dispose();
        obj.lod.geometry.dispose();
        loaded.delete(k);
      } else {
        obj.lod.visible = distance(k) > 430;
        obj.mesh.visible = !obj.lod.visible;
      }
    for (const k of land.data.tiles
      .filter((k) => distance(k) < 605)
      .sort((a, b) => distance(a) - distance(b))) {
      if (pending.has(k) || loaded.has(k)) continue;
      pending.set(
        k,
        load<Model[]>("/" + id + "/" + k + ".bin").then(async (data) => {
          if (distance(k) > 750) {
            pending.delete(k);
            return;
          }
          const obj = buildings(data, land, mat, skip);
          obj.mesh.castShadow = obj.mesh.receiveShadow = mat !== initial;
          loaded.set(k, obj);
          root.add(obj.mesh, obj.lod);
          obj.lod.visible = distance(k) > 430;
          obj.mesh.visible = !obj.lod.visible;
          pending.delete(k);
          layer.refresh();
        }),
      );
    }
    layer.refresh();
  }
  function detail(material: T.MeshStandardMaterial) {
    if (hasPhotos) void layer.start();
    initial.map?.dispose();
    initial.dispose();
    mat = material;
    for (const obj of loaded.values()) {
      obj.mesh.material = obj.lod.material = mat;
      obj.mesh.receiveShadow = obj.mesh.castShadow = true;
    }
  }
  return {
    update,
    loaded,
    pending,
    detail,
    get revision() {
      return layer.revision;
    },
  };
}
