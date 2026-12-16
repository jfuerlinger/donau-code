import * as T from "three/webgpu";
import { part, bake, group, oval } from "../../packages/engine/models";
import { seating, entry, aisle, standAisle, approach } from "./stands";
import { type Pt, type Land } from "../../packages/engine/geo";
const cream = 0xf5ebda,
  concrete = 0xa7a6a8,
  ink = 0x1b2741,
  glass = 0x365679,
  blue = 0x1971ce;
function frame(
  parent: T.Group,
  x: number,
  z: number,
  yaw: number,
  edges: Pt[][],
) {
  const g = group(parent, x, 0, z);
  g.rotation.y = yaw;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const world = (u: number, v: number): Pt => [
    x + u * c + v * s,
    z - u * s + v * c,
  ];
  const local = (a: number, b: number): Pt => [
    (a - x) * c - (b - z) * s,
    (a - x) * s + (b - z) * c,
  ];
  const edge = (a: number, b: number, d: number, e: number) =>
    edges.push([world(a, b), world(d, e)]);
  return { g, local, world, edge };
}
export function heroes(root: T.Group, land: Land, edges: Pt[][]) {
  const office = frame(root, 235, -686, 0.89, edges),
    stadium = frame(root, 194, -562, -0.61, edges);
  const o = office.g,
    s = stadium.g;
  const floor = 5.96;
  part(o, 0xb7b2ae, -15, floor - 0.35, 0, 72, 0.7, 16);
  part(o, 0x44455b, -22, floor + 0.015, 0, 31, 0.025, 4);
  part(o, 0xe07b43, -22, floor + 0.034, 0, 31, 0.03, 0.13);
  part(o, ink, 18, 8, 0, 42, 5, 14);
  for (const i of [-1, 1]) {
    part(o, glass, -20, 8, i * 6.9, 34, 4, 0.2);
    part(o, glass, -37, 8, i * 4.6, 0.2, 4, 4.7);
    part(o, cream, -23, 8, i * 4.5, 0.3, 4, 5);
    part(o, cream, -37, 8, i * 2.35, 0.4, 4, 0.3);
    for (let j = 0; j < 20; j++)
      part(o, cream, -36 + j * 3.8, 8, i * 7, 0.38, 4, 0.48);
    office.edge(-37, i * 7, 37, i * 7);
    office.edge(-37, i * 7, -37, i * 2.3);
    office.edge(-23, i * 7, -23, i * 2);
    office.edge(-38, i * 2.5, -38, i * 7);
  }
  office.edge(-3, -7, -3, 7);
  office.edge(37, -7, 37, 7);
  for (let k = 0; k < 6; k++) {
    const y = 10 + k * 3.05;
    part(o, cream, 0, y, 0, 73, 1.31, 15.4);
    part(o, glass, 0, y + 1.5, 0, 72.7, 1.8, 15.1);
    for (const i of [-1, 1]) {
      for (let j = -35; j <= 35; j += 2.5)
        part(o, 0xcecec6, j, y + 1.5, i * 7.58, 0.11, 1.87, 0.15);
      const end = part(o, cream, i * 36.5, y, 2, 8, 1.34, 13);
      end.rotation.y = -i * 0.43;
      part(o, glass, i * 36.5, y + 1.5, 2, 7.85, 1.8, 12.76).rotation.y =
        -i * 0.43;
      for (let j = -2; j < 3; j++)
        part(
          o,
          0xd7d8d2,
          i * (40.1 + j * 0.82),
          y + 1.5,
          3.54 - j * 1.82,
          0.18,
          1.87,
          0.14,
        );
    }
    part(o, glass, 1, y + 1, 7.6, 24, 2.7, 3.5);
    part(o, cream, 1, y, 7.7, 24.4, 1.2, 3.7);
  }
  part(o, cream, 0, 28.27, 0, 75, 0.48, 16);
  part(o, concrete, 1, 29, 1, 21, 3.6, 10);
  part(o, 0x1c4352, -39, 9.62, 0, 9, 0.27, 9);
  part(o, 0x50e5d0, -43.5, 9.62, 0, 0.1, 0.19, 9);
  for (let j = 0; j < 6; j++) {
    const u = -34 + j * 5;
    part(o, 0xffefad, u, 9.28, 0, 2, 0.08, 0.52);
    if (j < 2) {
      part(o, 0xb76136, u, 6.41, 4, 3.5, 0.95, 1.5);
      oval(o, 0x398565, u, 7.4, 4, 0.8, 0.93, 0.8);
    } else {
      part(o, 0xd68b55, u, 6.75, -3, 3.6, 0.15, 1.6);
      for (const i of [-1, 1])
        part(o, ink, u + i * 1.5, 6.35, -3, 0.1, 0.81, 1.4);
      part(o, ink, u, 7.43, -3.3, 1.49, 1.05, 0.12);
      part(o, 0x38d2bf, u, 7.43, -3.23, 1.3, 0.77, 0.02);
      part(o, ink, u, 6.49, -1.69, 0.75, 0.19, 0.74);
      part(o, ink, u, 6.87, -1.34, 0.73, 0.77, 0.12);
    }
  }
  for (const i of [-1, 1]) {
    for (const x of [-47, -44, -41]) {
      part(o, ink, x, 6.42, i * 6.7, 0.18, 1, 0.18);
      part(o, cream, x, 6.81, i * 6.7, 0.2, 0.1, 0.2);
    }
    part(o, 0x645666, -40, 6.26, i * 5.6, 4, 0.65, 1.3);
    for (let j = 0; j < 5; j++)
      oval(o, 0x3e825b, -41.6 + j * 0.8, 6.84, i * 5.6, 0.65, 0.7, 0.62);
  }

  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 10 + i * 3.05;
      part(o, ink, 0, y + 0.61, sign * 7.72, 73, 0.074, 0.18);
      for (let j = 0; j < 7; j++) {
        part(
          o,
          0xb2bec5,
          -33 + j * 10,
          y + 1.54,
          sign * 7.85,
          0.13,
          1.94,
          0.76,
        );
      }
    }
    part(o, 0x536171, -42.48, 7.74, sign * 3.84, 0.17, 3.54, 0.17);
    part(o, ink, -40, 9.43, sign * 3.84, 6.52, 0.16, 0.18);
    part(o, 0xffefad, -40, 9.333, sign * 3.77, 5.9, 0.05, 0.077);
    for (let k = 0; k < 8; k++)
      part(o, ink, -37.4 - k * 0.75, 9.42, sign * 2, 0.087, 0.17, 4);
  }
  for (let j = 0; j < 12; j++)
    part(o, 0xb2bec5, -10 + j * 2, 19, 9.51, 0.1, 18, 0.27);
  for (let j = 0; j < 4; j++)
    part(o, ink, 0, 28.55 + j * 0.53, -4.13, 21, 0.14, 0.41);
  bake(o);
  // The pitch sits over the warehouse. Local v increases toward the city.
  part(s, 0x686e81, 0, 9, 0, 111, 12, 77);
  for (let i = 0; i < 16; i++)
    part(s, i % 2 ? 0x449a55 : 0x58ab5f, -45 + i * 6, 15, 0, 6, 0.1, 60);
  for (const i of [-1, 1]) {
    part(s, cream, 0, 15.075, i * 29, 95, 0.04, 0.16);
    part(s, cream, i * 47.4, 15.075, 0, 0.16, 0.04, 58);
    for (const v of [-1, 1]) {
      part(s, cream, i * 47.4, 16.3, v * 3.65, 0.17, 2.48, 0.17);
      part(s, cream, i * 40, 15.08, v * 10, 15, 0.04, 0.16);
    }
    part(s, cream, i * 47.4, 17.55, 0, 0.18, 0.17, 7.5);
    part(s, cream, i * 32.5, 15.08, 0, 0.16, 0.04, 20);
  }
  part(s, cream, 0, 15.08, 0, 0.16, 0.04, 58);
  part(
    s,
    cream,
    0,
    15.09,
    0,
    1,
    1,
    1,
    new T.TorusGeometry(8, 0.09, 6, 40),
  ).rotation.x = 1.57;
  const seatRows: T.InstancedMesh[] = [];
  for (let k = 0; k < 4; k++) {
    const side = group(s);
    side.rotation.y = (k * Math.PI) / 2;
    const length = k % 2 ? 79 : 115,
      offset = k % 2 ? 48 : 30;
    for (let row = 0; row < 10; row++) {
      const y = 15.2 + row * 0.43;
      const cut = k === 2 ? 20 : 0;
      for (const sign of [-1, 1]) {
        const span = length / 2 - sign * cut - 2.95;
        part(
          side,
          0x9898a5,
          cut + sign * (2.95 + span / 2),
          y - 0.31,
          offset + row * 0.93,
          span,
          0.62,
          1,
        );
      }
    }
    standAisle(side, k === 2 ? 20 : 0, offset, 5.9);
    part(
      side,
      0x9898a5,
      k === 2 ? 20 : 0,
      18.79,
      offset + 8.45,
      5.9,
      0.56,
      1.16,
    );
    for (let j = 0; j < length; j += 5) {
      const u = j - length / 2;
      if (k === 2 && Math.abs(u - 20) < 5) continue;
      part(side, cream, u, 14, offset + 9, 0.34, 21, 0.36);
      part(side, ink, u, 23.5, offset + 4, 0.22, 0.38, 13).rotation.x = 0.12;
      part(side, concrete, u, 21.5, offset + 9, 0.11, 6.9, 0.12).rotation.z =
        0.82;
      part(side, 0x718094, u, 12, offset + 8.8, 4.98, 15, 0.2);
      for (let j = 0; j < 5; j++)
        part(side, 0xb2bec5, u + j - 2, 12.6, offset + 9, 0.2, 12.6, 0.25);
      part(side, blue, u, 7.8, offset + 9, 4.9, 0.39, 0.2);
    }
    part(side, 0xe1e2db, 0, 24, offset + 5, length + 2, 0.54, 14).rotation.x =
      0.08;
    part(side, 0x2b4c8f, 0, 23.9, offset + 12, length + 2, 1.7, 0.45);
    part(side, cream, 0, 23.35, offset + 12.3, length + 2, 0.14, 0.08);
    bake(side);
    seatRows.push(seating(side, length, offset, k === 2 ? 20 : 0));
  }
  for (const u of [-54, 54])
    for (const v of [-36, 36]) {
      part(s, 0x536171, u, 26, v, 0.56, 15, 0.56);
      part(s, ink, u, 33, v, 7, 3, 0.6);
      for (let i = -4; i <= 4; i++)
        for (let j = -1; j < 2; j++)
          part(s, 0xfffada, u + i * 0.74, 33 + j * 0.89, v, 0.59, 0.65, 0.79);
    }
  approach(s, stadium.edge);
  stadium.edge(-57, -39, -23, -39);
  stadium.edge(-17, -39, 57, -39);
  stadium.edge(-57, 39, 57, 39);
  for (const u of [-57, 57]) stadium.edge(u, -39, u, 39);
  bake(s);
  const original = land.height;
  land.height = (x, z) => {
    const [u, v] = stadium.local(x, z),
      [a, b] = office.local(x, z);
    if (Math.abs(u + 20) < 2.95 && v >= entry.start && v < entry.end)
      return entry.height(v);
    if (
      Math.abs(u - (v < 0 ? -20 : 0)) < 2.95 &&
      Math.abs(v) >= 29.5 &&
      Math.abs(v) <= 39
    )
      return aisle.height(Math.abs(v));
    if (Math.abs(v) < 2.95 && Math.abs(u) >= 47.5 && Math.abs(u) <= 57)
      return aisle.height(Math.abs(u) - 18);
    if (Math.abs(u) <= 57 && Math.abs(v) <= 39)
      return (
        15.08 + Math.max(0, Math.abs(u) - 47.6, Math.abs(v) - 29.6) * 0.465
      );
    if (a >= -51 && a <= 21 && Math.abs(b) <= 8) return floor + 0.05;
    return original(x, z);
  };
  return {
    office,
    stadium,
    seatRows,
    // Reserve room for the lane offset and body of passing cars.
    // Check whole segments, including those with both endpoints outside.
    clearRoute(path: Pt[]) {
      let [u, v] = stadium.local(...path[0]);
      for (let j = 1; j < path.length; j++) {
        const [a, b] = stadium.local(...path[j]);
        if (
          Math.min(a, u) < -14 &&
          Math.max(a, u) > -26 &&
          Math.min(b, v) < entry.end + 3 &&
          Math.max(b, v) > entry.start - 3
        )
          return false;
        u = a;
        v = b;
      }
      return true;
    },
    onStairs(x: number, z: number) {
      const [u, v] = stadium.local(x, z);
      return (
        (Math.abs(u + 20) < 3.1 && v >= entry.start && v <= -29.5) ||
        (Math.abs(u) < 2.95 && v >= 29.5 && v <= 39) ||
        (Math.abs(v) < 2.95 && Math.abs(u) >= 47.5 && Math.abs(u) <= 57)
      );
    },
    paved(x: number, z: number) {
      const [a, b] = office.local(x, z),
        [u, v] = stadium.local(x, z);
      return (
        (a > -51.25 && a < 38 && Math.abs(b) < 8.26) ||
        (Math.abs(u) < 58 && Math.abs(v) < 40) ||
        (Math.abs(u + 20) < 3.35 && v >= entry.start - 0.5 && v < -38)
      );
    },
    skip: (x: number, z: number) => {
      const [a, b] = office.local(x, z),
        [u, v] = stadium.local(x, z);
      return (
        (Math.abs(a) < 45 && Math.abs(b) < 13) ||
        (Math.abs(u) < 59 && Math.abs(v) < 42)
      );
    },
  };
}
