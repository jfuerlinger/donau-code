import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvas, texture, type Land } from "./geo";
const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1);
const paints = new Map<number, T.MeshLambertMaterial>();
export function part(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = cube,
) {
  if (!paints.has(color))
    paints.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
  const mesh = new T.Mesh(geo, paints.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
export function oval(
  o: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return part(o, c, x, y, z, w, h, d, ball);
}
export function group(o: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  o.add(g);
  return g;
}
const solid = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
export function bake(o: T.Group) {
  const parts: T.BufferGeometry[] = [];
  for (const m of [...o.children])
    if (m instanceof T.Mesh) {
      m.updateMatrix();
      const g = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      const n = g.attributes.position.count,
        colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) m.material.color.toArray(colors, 3 * i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      g.deleteAttribute("uv");
      parts.push(g);
      o.remove(m);
    }
  if (parts.length) o.add(new T.Mesh(mergeGeometries(parts), solid));
}
const black = 0x1c2033,
  skin = 0xd98b66;
export function human(parent: T.Group, jacket = 0x00b8b1, bag = true) {
  const body = group(parent),
    torso = group(body, 0, 0.91);
  oval(torso, jacket, 0, 0.28, 0, 0.267, 0.39, 0.166);
  part(torso, jacket, 0, 0.15, 0, 0.434, 0.31, 0.29);
  oval(torso, 0x087779, 0, 0.52, 0.06, 0.265, 0.133, 0.188);
  part(torso, skin, 0, 0.61, 0, 0.15, 0.18, 0.15);
  oval(torso, skin, 0, 0.771, -0.02, 0.148, 0.194, 0.154);
  oval(torso, 0x302235, 0, 0.856, 0.007, 0.166, 0.146, 0.17);
  for (let i = -1; i <= 1; i++)
    oval(torso, 0x342536, i * 0.082, 0.935, -0.055, 0.084, 0.085, 0.12);
  part(torso, 0x302235, 0, 0.79, 0.11, 0.235, 0.14, 0.08);
  for (const i of [-1, 1]) {
    oval(torso, skin, i * 0.141, 0.767, 0, 0.03, 0.048, 0.03);
    part(torso, black, i * 0.071, 0.779, -0.157, 0.102, 0.056, 0.02);
  }
  if (bag) {
    part(torso, black, 0, 0.27, 0.189, 0.39, 0.475, 0.19);
    part(torso, 0x453d58, 0, 0.191, 0.288, 0.34, 0.23, 0.06);
    part(torso, 0xfc8754, 0, 0.391, 0.295, 0.12, 0.064, 0.02);
    for (const i of [-1, 1])
      part(torso, black, i * 0.17, 0.497, -0.005, 0.06, 0.094, 0.36);
  }
  bake(torso);
  const limbs = [-1, 1].map((s) => {
    const hip = group(body, s * 0.112, 0.94),
      knee = group(hip, 0, -0.418),
      arm = group(torso, s * 0.264, 0.47);
    oval(hip, 0x272b46, 0, -0.215, 0, 0.113, 0.291, 0.126);
    part(knee, 0x252842, 0, -0.18, 0, 0.151, 0.426, 0.16);
    part(knee, 0xf6e8d6, 0, -0.43, -0.052, 0.184, 0.128, 0.318);
    part(knee, 0xfd7442, 0, -0.39, 0.082, 0.182, 0.065, 0.057);
    oval(arm, jacket, 0, -0.13, 0, 0.105, 0.23, 0.118);
    part(arm, jacket, 0, -0.39, -0.036, 0.143, 0.31, 0.148).rotation.x = 0.24;
    oval(arm, skin, 0, -0.578, -0.083, 0.078, 0.115, 0.076);
    bake(hip);
    bake(knee);
    bake(arm);
    return { hip, knee, arm, s };
  });
  let phase = 0;
  function animate(
    dt: number,
    speed: number,
    riding = 0,
    jump = false,
    stair = false,
  ) {
    const walk = Math.min(1, Math.abs(speed) * 0.48);
    phase +=
      dt *
      (stair
        ? (Math.abs(speed) * Math.PI) / 0.55
        : 4 + Math.min(11, Math.abs(speed) * 1.75));
    torso.position.y = 0.91 + 0.037 * Math.abs(Math.sin(phase)) * walk;
    torso.rotation.x = riding ? -0.3 : -0.12 * walk;
    for (const { hip, knee, arm, s } of limbs) {
      const a = Math.sin(phase) * s * walk;
      hip.rotation.x =
        riding === 3 ? 0.92 + a * 0.45 : jump ? 0.48 * s : a * 0.74;
      knee.rotation.x =
        riding === 3
          ? -0.98 + a * 0.45
          : -Math.max(0, Math.cos(phase) * s) * walk * 0.82;
      if (stair && !jump && !riding) {
        const lift = Math.max(0, Math.cos(phase) * s) * walk;
        hip.rotation.x += lift * 0.73;
        knee.rotation.x -= lift * 0.49;
      }
      arm.rotation.x = riding ? 1.12 : -a * 0.72;
    }
  }
  return { body, animate, torso, limbs, jacket };
}
export function vehicle(root: T.Group, kind: number, color = 0xea4d37) {
  const m = group(root);
  if (kind === 1) {
    part(m, black, 0, 0.35, 0, 1.87, 0.35, 4.27);
    part(m, color, 0, 0.66, 0, 1.9, 0.45, 4.35);
    part(m, color, 0, 0.914, 0, 1.83, 0.15, 4.05);
    part(m, 0x283651, 0, 1.14, 0.18, 1.68, 0.64, 2.38);
    part(m, color, 0, 1.478, 0.21, 1.755, 0.106, 2.16);
    for (const s of [-1, 1]) {
      for (const z of [-0.99, 0.23, 1.37])
        part(m, color, s * 0.826, 1.18, z, 0.079, 0.55, 0.102);
      part(m, color, s * 0.975, 1, -0.82, 0.21, 0.128, 0.25);
      part(m, 0xffefd0, s * 0.619, 0.72, -2.181, 0.528, 0.152, 0.04);
      part(m, 0xff2e53, s * 0.629, 0.742, 2.18, 0.56, 0.143, 0.043);
      for (const z of [-1.4, 1.39]) {
        part(
          m,
          0x191726,
          s * 0.874,
          0.386,
          z,
          0.375,
          0.24,
          0.375,
          new T.CylinderGeometry(1, 1, 1, 16),
        ).rotation.z = 1.571;
        part(
          m,
          0xb6bacb,
          s * 0.998,
          0.386,
          z,
          0.205,
          0.027,
          0.205,
          new T.CylinderGeometry(1, 1, 1, 12),
        ).rotation.z = 1.571;
      }
    }
    part(m, 0x151828, 0, 0.4, 2.184, 1.81, 0.11, 0.08);
    part(m, 0x151828, 0, 0.748, 2.188, 1.83, 0.24, 0.055);
    for (const dir of [-1, 1]) {
      part(m, 0xff4847, dir * 0.606, 0.764, 2.221, 0.566, 0.117, 0.04);
      part(m, 0xffaf69, dir * 0.765, 0.764, 2.25, 0.148, 0.055, 0.02);
      part(m, 0xfdeac2, dir * 0.079, 0.693, 2.227, 0.146, 0.032, 0.03);
      part(m, 0x303446, dir * 0.66, 0.32, 2.2, 0.23, 0.087, 0.11);
      part(m, 0xa7aebe, dir * 0.97, 0.39, 0, 0.025, 0.06, 2.3);
      part(m, 0x241e2e, dir * 0.956, 0.78, 0.765, 0.025, 0.042, 0.213);
      part(m, 0x241e2e, dir * 0.956, 0.78, -0.435, 0.025, 0.042, 0.213);
      part(m, 0x4c5978, dir * 0.786, 1.17, 1.379, 0.05, 0.548, 0.02);
    }
    part(m, 0x1e2336, 0, 1.472, 1.399, 1.75, 0.066, 0.175);
    part(m, 0xf45c40, 0, 1.466, 1.489, 0.48, 0.034, 0.019);
    part(m, black, 0, 0.91, 2.06, 1.87, 0.036, 0.092);
    part(m, black, 0, 0.61, -2.183, 0.83, 0.246, 0.05);
    part(m, 0xffeddb, 0, 0.587, 2.183, 0.48, 0.123, 0.052);
  } else {
    const bike = kind === 3,
      r = bike ? 0.344 : 0.119;
    for (const s of [-1, 1]) {
      const z = s * (bike ? 0.68 : 0.51);
      part(
        m,
        black,
        0,
        r,
        z,
        1,
        1,
        1,
        new T.TorusGeometry(r * 0.89, r * 0.11, 6, 24),
      ).rotation.y = 1.571;
      part(m, black, 0, 0.238, z, 0.052, 0.043, 2 * r).rotation.x = 0.91;
    }
    part(
      m,
      color,
      0,
      bike ? 0.45 : 0.15,
      0,
      bike ? 0.08 : 0.2,
      0.077,
      bike ? 1.47 : 1.04,
    );
    part(m, color, 0, 0.664, -0.549, 0.068, 0.982, 0.067).rotation.x = 0.14;
    part(m, black, 0, 1.15, -0.484, 0.67, 0.06, 0.075);
    if (bike) {
      part(m, black, 0, 0.875, 0.289, 0.207, 0.079, 0.298);
      part(m, color, 0, 0.626, 0.248, 0.072, 0.6, 0.07).rotation.x = 0.21;
      part(m, color, 0, 0.672, -0.177, 0.066, 0.059, 0.92).rotation.x = 0.61;
    }
  }
  bake(m);
  return m;
}
export function trees(root: T.Group, land: Land) {
  const pts = land.data.trees,
    mat = new T.MeshLambertMaterial({ flatShading: true });
  const leaves = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    mat,
    pts.length * 3,
  );
  const trunks = new T.InstancedMesh(
      new T.CylinderGeometry(0.13, 0.25, 1, 6),
      mat,
      pts.length,
    ),
    d = new T.Object3D();
  pts.forEach(([x, z], i) => {
    const y = land.height(x, z),
      h = 5 + ((i * 13) % 9) * 0.54;
    d.position.set(x, y + h * 0.32, z);
    d.scale.set(1, h * 0.7, 1);
    d.updateMatrix();
    trunks.setMatrixAt(i, d.matrix);
    trunks.setColorAt(i, new T.Color(0x684541));
    for (let a = 0; a < 3; a++) {
      d.position.set(
        x + Math.sin(i + a * 2) * h * 0.135,
        y + h * (a === 0 ? 0.81 : 0.59),
        z + Math.cos(i + a * 2) * h * 0.135,
      );
      d.scale.set(h * 0.248, h * 0.33, h * 0.254);
      d.updateMatrix();
      leaves.setMatrixAt(i * 3 + a, d.matrix);
      leaves.setColorAt(
        i * 3 + a,
        new T.Color(
          [0x51865f, 0x7d994d, 0x30665b, 0x99a34f][i % 4],
        ).multiplyScalar(a === 0 ? 1.19 : 0.76),
      );
    }
  });
  root.add(trunks, leaves);
  return { leaves, trunks };
}
export function shadow(root: T.Group, size: number) {
  const c = canvas(64, 64),
    g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, "#1c112ede");
  g.addColorStop(1, "#23153000");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const m = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({
      map: texture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  root.add(m);
  return m;
}
