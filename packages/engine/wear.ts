import * as T from "three/webgpu";
import { canvas, texture } from "./geo";

type Dents = { front: number; rear: number; left: number; right: number };
const originals = new WeakMap<T.Mesh, T.BufferGeometry>();

// Detailed traffic shares its meshes with the player car. Only allocate a
// private vertex buffer on the first hit. Rebuild from pristine positions.
export function deform(vehicle: T.Group, car: boolean, d: Dents) {
  const clean = !(d.front || d.rear || d.left || d.right);
  const crumple = (value: number) => Math.sqrt(value / 100);
  const front = crumple(d.front),
    rear = crumple(d.rear);
  const left = crumple(d.left),
    right = crumple(d.right);
  for (const mesh of vehicle.children) {
    if (!(mesh instanceof T.Mesh)) continue;
    if (mesh.geometry.type === "PlaneGeometry") {
      if (!mesh.material.transparent) mesh.position.z = 2.192 - 0.51 * rear;
      continue;
    }
    if (clean) {
      const original = originals.get(mesh);
      if (original) {
        mesh.geometry.dispose();
        mesh.geometry = original;
        originals.delete(mesh);
      }
      continue;
    }
    if (!originals.has(mesh)) {
      originals.set(mesh, mesh.geometry);
      mesh.geometry = mesh.geometry.clone();
    }
    const source = originals.get(mesh)!.attributes.position;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = source.getX(i),
        y = source.getY(i),
        z = source.getZ(i);
      const end = z < 0 ? front : rear,
        side = x < 0 ? left : right;
      if (car) {
        const crush = Math.max(0, Math.abs(z) - 1.44) * end;
        const fold = Math.max(0, y - 0.45) * Math.min(1, crush * 3);
        const door =
          Math.max(0, 1 - Math.abs(z) / 1.53) *
          Math.min(1, Math.abs(x) * 2) *
          side;
        p.setXYZ(
          i,
          x - Math.sign(x) * door * 0.29,
          y + fold * (0.43 + 0.22 * Math.sin(13 * x)) - 0.07 * door,
          z - Math.sign(z) * crush * (0.67 + 0.12 * Math.sin(9 * x)),
        );
      } else {
        const bend = Math.max(0, y - 0.25);
        p.setXYZ(
          i,
          x + bend * (0.21 * (left - right) + 0.14 * front),
          y - 0.09 * bend * end,
          z - Math.sign(z) * Math.abs(z) * end * 0.31,
        );
      }
    }
    p.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  }
}

export function steam(root: T.Group) {
  const c = canvas(64, 64);
  const fade = c.createRadialGradient(32, 32, 1, 32, 32, 32);
  fade.addColorStop(0, "#ecedfa");
  fade.addColorStop(1, "#ecedfa00");
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  const map = texture(c);
  const wisps = Array.from({ length: 7 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
    );
    root.add(sprite);
    return sprite;
  });
  return (car: T.Group | undefined, total: number, time: number) => {
    wisps.forEach((s, i) => {
      s.visible = !!car && total >= 55;
      if (!s.visible || !car) return;
      const t = (time * 0.00066 + i / wisps.length) % 1;
      s.position.set(
        0.35 * Math.sin(2 * i + t * 3) + t * 0.51,
        1.02 + t * 1.98,
        -1.47 + 0.45 * t,
      );
      s.position.applyQuaternion(car.quaternion).add(car.position);
      s.scale.setScalar(0.52 + t * 1.64);
      s.material.opacity = (1 - t) * 0.64;
      s.material.color.setHex(total === 100 ? 0x555566 : 0xbcbcc6);
    });
  };
}
