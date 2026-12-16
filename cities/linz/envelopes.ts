import * as T from "three/webgpu";
import { part } from "../../packages/engine/models";
import type { Pt } from "../../packages/engine/geo";

// Local outlines in metres, simplified from the roof and wall rings in sheet
// 5336501. Keep the entrance level independent from the upper envelope.
const rear: Pt[] = [
  [-43.1, 4.3],
  [-43.1, -0.2],
  [-29.4, -8.1],
  [31, -8.1],
  [44.7, -0.2],
  [44.7, 4.2],
  [42.5, 4.2],
  [29.7, -3.2],
  [-28, -3.2],
  [-40.9, 4.2],
];
const main: Pt[] = [
  ...rear.slice(0, 6),
  [41.1, 4.2],
  [37.4, 9.3],
  [28, 3.9],
  [15.4, 3.9],
  [15.5, 10.4],
  [-13.8, 10.4],
  [-13.8, 3.9],
  [-26.1, 3.8],
  [-35.7, 9.3],
  [-38.4, 4.3],
];
function slab(
  o: T.Group,
  ring: Pt[],
  y: number,
  height: number,
  color: number,
) {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
  });
  geometry.rotateX(-Math.PI / 2);
  part(o, color, 0, y, 0, 1, 1, 1, geometry);
}
export function officeFloors(o: T.Group) {
  const sill = 0xf5ebda,
    glass = 0x365679;
  for (let i = 0; i < 6; i++) {
    const ring = i === 5 ? rear : main;
    const y = 9.4 + i * 3;
    slab(o, ring, y, 1.1, sill);
    slab(o, ring, y + 1.1, 1.9, glass);
    for (let j = 0; j < ring.length; j++) {
      const [a, b] = ring[j],
        [x, z] = ring[(j + 1) % ring.length];
      const len = Math.hypot(x - a, z - b),
        yaw = -Math.atan2(z - b, x - a);
      const bays = Math.ceil(len / 2.5);
      for (let k = 0; k < bays; k++) {
        part(
          o,
          0xb2bec5,
          a + ((x - a) * k) / bays,
          y + 2.05,
          b + ((z - b) * k) / bays,
          0.13,
          1.92,
          0.26,
        ).rotation.y = yaw;
      }
      part(
        o,
        0x1b2741,
        (a + x) / 2,
        y + 1.06,
        (b + z) / 2,
        len,
        0.1,
        0.18,
      ).rotation.y = yaw;
    }
  }
  slab(o, main, 24.4, 0.05, 0xa7a6a8);
  slab(o, rear, 27.4, 0.6, sill);
  part(o, 0x718094, 0.8, 27.45, 0.3, 11.8, 6.1, 6.3);
  for (const x of [-15, 15]) {
    part(o, 0x718094, x, 25.9, 0.35, 10.7, 2.9, 6.3);
    for (let k = 0; k < 6; k++)
      part(o, 0x1b2741, x, 24.8 + k * 0.43, 3.55, 10.5, 0.12, 0.19);
  }
}

// Outer eaves and raised inner rim of the four roof slopes. The screen
// stops above the storage hall and has a passage over the playable stairs.
export function stadiumRoof(s: T.Group) {
  const eaves: Pt[] = [
    [-71.6, -48.4],
    [68.7, -48.4],
    [68.7, 52.6],
    [-71.6, 52.6],
  ];
  const rim: Pt[] = [
    [-55.1, -37],
    [55, -37],
    [55, 36.1],
    [-55.1, 36.1],
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      [a, b] = eaves[i],
      [c, d] = eaves[j];
    const corners = [eaves[i], eaves[j], rim[j], rim[i]];
    const panel = new T.BufferGeometry();
    const top = corners.map(([x, z], k) => [x, k < 2 ? 26 : 27.4, z]);
    panel.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [...top, ...top.map(([x, y, z]) => [x, y - 0.45, z])].flat(),
        3,
      ),
    );
    const idx = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7];
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      idx.push(k, m, m + 4, k, m + 4, k + 4);
    }
    panel.setIndex(idx);
    panel.computeVertexNormals();
    part(s, 0xe1e2db, 0, 0, 0, 1, 1, 1, panel);
    const length = Math.hypot(c - a, d - b),
      yaw = -Math.atan2(d - b, c - a);
    const strip = (
      x: number,
      y: number,
      w: number,
      h: number,
      depth: number,
      color: number,
    ) => {
      const t = x / length;
      part(
        s,
        color,
        a + t * (c - a),
        y,
        b + t * (d - b),
        w,
        h,
        depth,
      ).rotation.y = yaw;
    };
    strip(length / 2, 25.15, length, 1.7, 0.42, 0x2b4c8f);
    strip(length / 2, 24.38, length, 0.14, 0.56, 0xf5ebda);
    const bays = Math.round(length / 4.7);
    for (let k = 0; k < bays; k++) {
      const centre = ((k + 0.5) * length) / bays;
      const bottom = i === 0 && Math.abs(a + centre + 20) < 6 ? 20.5 : 12.5;
      const h = 24.35 - bottom;
      strip(centre, bottom + h / 2, length / bays, h, 0.13, 0x718094);
      strip(centre, bottom + 0.17, length / bays, 0.34, 0.24, 0x2b4c8f);
      for (let m = 0; m < 8; m++)
        strip(
          ((k + m / 8) * length) / bays,
          bottom + h / 2,
          m ? 0.072 : 0.19,
          h,
          m ? 0.27 : 0.49,
          0xb2bec5,
        );
      const x = a + ((c - a) * k) / bays,
        z = b + ((d - b) * k) / bays;
      const dx = rim[i][0] + ((rim[j][0] - rim[i][0]) * k) / bays - x;
      const dz = rim[i][1] + ((rim[j][1] - rim[i][1]) * k) / bays - z;
      if (bottom === 12.5 && !(i === 0 && Math.abs(x + 20) < 6)) {
        const reach = Math.hypot(dx, dz);
        const brace = part(
          s,
          0xb2bec5,
          x + dx / 2,
          11,
          z + dz / 2,
          0.27,
          0.31,
          Math.hypot(reach, 3.8),
        );
        brace.rotation.set(
          Math.atan2(3.8, reach),
          Math.atan2(dx, dz),
          0,
          "YXZ",
        );
        part(
          s,
          0x1b2741,
          x + dx / 2,
          12.85,
          z + dz / 2,
          0.23,
          0.35,
          reach,
        ).rotation.y = Math.atan2(dx, dz);
      }
      const rib = part(
        s,
        0x1b2741,
        x + dx / 2,
        24.1,
        z + dz / 2,
        0.27,
        0.39,
        Math.hypot(dx, dz, 2.3),
      );
      rib.rotation.set(
        -Math.atan2(2.3, Math.hypot(dx, dz)),
        Math.atan2(dx, dz),
        0,
        "YXZ",
      );
    }
  }
}
