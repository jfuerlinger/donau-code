import * as T from "three/webgpu";
import { canvas, texture } from "../geo";
import type { Surface } from "./surfaces";

// Keep the baked draw calls batched by finish, projecting in local metres per face.
export function refineBuildings(
  parts: T.Group[],
  finishes: Map<number, [T.Material, number]>,
  fallback: T.MeshStandardMaterial,
) {
  for (const part of parts)
    part.traverse((child) => {
      if (!(child instanceof T.Mesh) || !child.geometry.attributes.color)
        return;
      const g = child.geometry as T.BufferGeometry;
      const { position: p, normal: n, color: c } = g.attributes;
      const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
      const sets = new Map<T.Material, number[]>(),
        tint = new T.Color();
      for (let i = 0; i < p.count; i += 3) {
        const id = tint.fromBufferAttribute(c, i).getHex();
        const finish = finishes.get(id);
        const [mat, scale] = finish ?? [fallback, 4];
        if (!sets.has(mat)) sets.set(mat, []);
        const list = sets.get(mat)!;
        const up = Math.abs(n.getY(i)) > 0.7,
          side = Math.abs(n.getX(i)) > 0.7;
        for (let j = i; j < i + 3; j++) {
          list.push(j);
          const u = side ? p.getZ(j) : p.getX(j),
            v = up ? -p.getZ(j) : p.getY(j);
          uv.setXY(j, u / scale, v / scale);
        }
      }
      let at = 0;
      const idx = new Uint32Array(p.count);
      for (const [mat, ids] of sets) {
        idx.set(ids, at);
        g.addGroup(at, ids.length, g.groups.length);
        at += ids.length;
      }
      g.setIndex(new T.BufferAttribute(idx, 1));
      g.setAttribute("uv", uv);
      child.material = [...sets.keys()];
      child.castShadow = true;
      child.receiveShadow = true;
    });
}

export function finishes(
  wall: Surface,
  metal: Surface,
  brick: Surface,
  forecourt: T.Material,
  grass: Surface,
) {
  const concrete = new T.MeshStandardMaterial({
    ...wall,
    color: 0xe9e9e9,
    normalScale: new T.Vector2(0.65, 0.65),
  });
  const cladding = new T.MeshStandardMaterial({
    ...wall,
    color: 0xffffff,
    vertexColors: true,
    normalScale: new T.Vector2(0.49, 0.49),
  });
  const strips = canvas(2048, 1024),
    rooms = canvas(2048, 1024);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 10; col++) {
      const n = 10 * row + col,
        x = col * 204.8,
        y = row * 256;
      strips.fillStyle = ["#587084", "#4d5e75", "#3f526a", "#39485d"][n % 4];
      strips.fillRect(x, y, 206, 256);
      strips.fillStyle = "#283546";
      strips.fillRect(x, y, 6, 256);
      strips.fillStyle = "#adbac0";
      strips.fillRect(x + 6, y, 3, 256);
      if ((n * 17) % 11 < 4) {
        const light = rooms.createLinearGradient(0, y + 54, 0, y + 220);
        light.addColorStop(0, n % 4 ? "#ffcd85" : "#abebff");
        light.addColorStop(0.51, n % 4 ? "#b65f35" : "#547b96");
        light.addColorStop(1, "#301c2e");
        rooms.fillStyle = light;
        rooms.fillRect(x + 12, y + 54, 191, 167);
        rooms.fillStyle = "#100f1a";
        rooms.fillRect(x + 104, y + 54, 6, 168);
        rooms.fillRect(x + 22, y + 167, 41, 37);
        rooms.fillRect(x + 67, y + 198, 116, 7);
        rooms.fillStyle = "#fff4e6";
        rooms.fillRect(x + 30, y + 87, 113, 6);
      }
      if (n % 7 === 0) {
        strips.fillStyle = "#efcb9e";
        strips.fillRect(x + 14, y + 116, 132, 7);
      }
      for (let j = 0; j < (n * 47) % 31; j++) {
        strips.fillStyle = j % 2 ? "#b5b6b0" : "#8c979e";
        strips.fillRect(x + 9, y + 50 + j * 5, 196, 4);
        rooms.fillStyle = "#100f1a90";
        rooms.fillRect(x + 9, y + 50 + j * 5, 196, 3);
      }
    }
  const glazing = texture(strips);
  glazing.repeat.set(1 / 12.5, 1 / 12.2);
  const warm = texture(rooms);
  warm.repeat.copy(glazing.repeat);
  const glass = new T.MeshStandardMaterial({
    emissiveMap: warm,
    emissive: 0xffe6da,
    map: glazing,
    metalness: 0.61,
    roughness: 0.15,
  });
  const panel = new T.MeshStandardMaterial({
    map: metal.map,
    color: new T.Color(1.45, 1.65, 2.15),
    normalMap: metal.normalMap,
    normalScale: new T.Vector2(0.12, 0.12),
    roughnessMap: metal.roughnessMap,
    metalness: 0.61,
    roughness: 0.68,
  });

  const turf = new T.MeshStandardMaterial({
    ...grass,
    vertexColors: true,
    color: 0xffffff,
  });
  const masonry = new T.MeshStandardMaterial({ ...brick });
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.33,
    roughness: 0.47,
  });
  const steel = new T.MeshStandardMaterial({
    normalMap: metal.normalMap,
    normalScale: new T.Vector2(0.055, 0.055),
    vertexColors: true,
    metalness: 0.64,
    roughness: 0.36,
  });
  const lights = new T.MeshStandardMaterial({
    color: 0xfff3d9,
    emissive: 0xffe6c1,
    emissiveIntensity: 1.75,
  });
  const map = new Map<number, [T.Material, number]>();
  for (const k of [0xf5ebda, 0xa7a6a8, 0xadadaf, 0x9898a5])
    map.set(k, [cladding, 4.2]);
  for (const k of [0x718094, 0x686e81]) map.set(k, [panel, 2.1]);
  for (const k of [0x365679, 0x1c4352]) map.set(k, [glass, 1]);
  for (const k of [0xb2bec5, 0x536171, 0x1b2741]) map.set(k, [steel, 1]);
  for (const k of [0xfffada, 0xffefad, 0x50e5d0, 0xffdb9c])
    map.set(k, [lights, 1]);
  for (const k of [0x449a55, 0x58ab5f]) map.set(k, [turf, 2.9]);
  map.set(0xb7b2ae, [forecourt, 2.4]);
  map.set(0x645666, [masonry, 2.4]);
  map.set(0xbfc4ce, [concrete, 4]);
  return { map, paint, glass };
}
