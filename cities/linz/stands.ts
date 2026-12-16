import * as T from "three/webgpu";
import { part, bake, group } from "../../packages/engine/models";
import { canvas, texture } from "../../packages/engine/geo";
import { staircase } from "../../packages/engine/stairs";

const stone = 0xadadaf,
  edge = 0xdedfdc,
  steel = 0x536171,
  rail = 0xb2bec5,
  blue = 0x165bad,
  slate = 0x1b2741;
export const entry = staircase(-68.5, -39, 4.58, 19.07, 6, 14, 1.28);
export const aisle = staircase(29.5, 37.87, 15.08, 19.07, 1, 27, 0);

// The walkable aisle splits the rise of each seating tier into three treads.
export function standAisle(
  side: T.Group,
  x: number,
  offset: number,
  width: number,
) {
  const shift = offset - 30;
  for (const { front, back, height } of aisle.sections[0].steps) {
    part(
      side,
      stone,
      x,
      height - 0.26,
      shift + (front + back) / 2,
      width,
      0.52,
      back - front,
    );
    part(
      side,
      0xffd57a,
      x,
      height + 0.005,
      shift + front + 0.028,
      width,
      0.011,
      0.056,
    );
  }
}

export function approach(
  parent: T.Group,
  edgeWall: (a: number, b: number, c: number, d: number) => void,
) {
  const g = group(parent, -20);
  const beam = (
    color: number,
    x: number,
    from: number,
    h0: number,
    to: number,
    h1: number,
    w: number,
    h: number,
  ) => {
    part(
      g,
      color,
      x,
      (h0 + h1) / 2,
      (from + to) / 2,
      w,
      h,
      Math.hypot(to - from, h1 - h0) + 0.02,
    ).rotation.x = -Math.atan2(h1 - h0, to - from);
  };
  for (const { steps, from, to, base, level, platform } of entry.sections) {
    beam(stone, 0, from, base - 0.12, to, level - 0.12, 5.98, 0.26);
    for (const { front, back, height } of steps) {
      part(
        g,
        stone,
        0,
        height - 0.1,
        (front + back) / 2,
        6,
        0.2,
        back - front + 0.005,
      );
      part(g, edge, 0, height - 0.014, front + 0.021, 6.01, 0.028, 0.064);
      part(g, 0x444c57, 0, height + 0.002, front + 0.067, 5.9, 0.005, 0.021);
    }
    const span = platform || 1.14;
    part(g, stone, 0, level - 0.17, to + span / 2, 6, 0.34, span + 0.01);
    for (const s of [-1, 1]) {
      const x = s * 2.9;
      beam(blue, x, from, base, to, level, 0.19, 0.56);
      part(g, blue, x, level, to + span / 2, 0.19, 0.56, span);
      part(
        g,
        steel,
        s * 2.39,
        (level + 4) / 2,
        to + span / 2,
        0.28,
        level - 4,
        0.32,
      );
      part(g, steel, s * 2.39, 4.6, to + span / 2, 0.64, 0.8, 0.67);
      beam(steel, s * 2.39, from, base - 0.41, to, level - 0.41, 0.24, 0.31);
      if (platform) {
        beam(steel, s * 2.39, from, 4.6, to, level - 0.59, 0.115, 0.12);
        beam(steel, s * 2.39, from, base - 0.61, to, 4.6, 0.115, 0.12);
      }
      for (const dy of [0.56, 1.09]) {
        beam(rail, x, from, base + dy, to, level + dy, 0.057, 0.058);
        part(g, rail, x, level + dy, to + span / 2, 0.057, 0.058, span);
      }
      for (let i = 0; i < 28; i++) {
        const d = i / 28,
          w = i % 7 === 0 ? 0.064 : 0.024;
        part(
          g,
          i % 7 ? rail : steel,
          x,
          base + (level - base) * d + 0.647,
          from + d * (to - from),
          w,
          0.87,
          w,
        );
      }
      for (let i = 0; i < 9; i++) {
        part(
          g,
          i === 0 ? steel : rail,
          x,
          level + 0.655,
          to + (span * i) / 9,
          0.036,
          0.86,
          0.036,
        );
      }
      part(
        g,
        0xffefad,
        s * 2.793,
        level + 0.093,
        to + span / 2,
        0.035,
        0.075,
        0.59,
      );
      part(g, 0xffefad, s * 2.71, level + 0.009, to + 0.19, 0.17, 0.018, 0.3);
    }
    part(g, steel, 0, level - 0.46, to + span / 2, 5.71, 0.26, 0.38);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 2.95;
    edgeWall(x - 20, entry.start - 0.44, x - 20, entry.end + 0.35);
    part(g, blue, x, 6.97, entry.start - 0.32, 0.38, 4.92, 0.52);
    part(g, slate, x, 4.84, entry.start - 0.32, 0.58, 0.67, 0.67);
    part(
      g,
      0xffefad,
      x - sign * 0.205,
      7.1,
      entry.start - 0.51,
      0.039,
      3.8,
      0.044,
    );
  }
  part(g, blue, 0, 9.24, entry.start - 0.32, 6.29, 0.87, 0.55);
  part(g, slate, 0, 9.24, entry.start - 0.64, 5.78, 0.65, 0.14);
  part(g, 0xffefad, 0, 8.805, entry.start - 0.32, 5.76, 0.044, 0.21);
  const c = canvas(1024, 128);
  c.fillStyle = "#132f55";
  c.fillRect(0, 0, 1024, 128);
  c.fillStyle = "#f1faf9";
  c.font = "900 98px sans-serif";
  c.textAlign = "center";
  c.fillText("3", 512, 99);
  for (const x of [154, 298, 726, 870]) {
    c.beginPath();
    c.moveTo(x - 31, 76);
    c.lineTo(x, 45);
    c.lineTo(x + 31, 76);
    c.strokeStyle = "#b4e1f4";
    c.lineWidth = 11;
    c.stroke();
  }
  const plate = new T.Mesh(
    new T.PlaneGeometry(5.58, 0.63),
    new T.MeshBasicMaterial({ map: texture(c) }),
  );
  plate.rotation.y = Math.PI;
  plate.position.set(0, 9.24, entry.start - 0.72);
  bake(g);
  g.add(plate);
}

// A folded seat shell with a raked back and pedestal, shared by all rows.
export function seating(
  side: T.Group,
  length: number,
  offset: number,
  cut: number,
) {
  const profile = new T.Shape();
  profile.moveTo(-0.055, 0);
  for (const [z, y] of [
    [0.055, 0],
    [0.055, 0.33],
    [0.22, 0.33],
    [0.31, 0.78],
    [0.24, 0.78],
    [0.15, 0.42],
    [-0.23, 0.42],
    [-0.23, 0.34],
    [-0.055, 0.34],
  ])
    profile.lineTo(z, y);
  profile.closePath();
  const shell = new T.ExtrudeGeometry(profile, {
    depth: 0.65,
    bevelEnabled: false,
  });
  shell.translate(0, 0, -0.325).rotateY(-Math.PI / 2);
  const seats = new T.InstancedMesh(
    shell,
    new T.MeshStandardMaterial({ roughness: 0.5 }),
    length * 10,
  );
  seats.count = 0;
  const matrix = new T.Matrix4(),
    tint = new T.Color();
  for (let row = 0; row < 10; row++)
    for (let j = 0; j < length; j++) {
      const u = j - length / 2;
      if (j % 14 < 2 || Math.abs(u - cut) < 3.42) continue;
      const color =
        (j + row * 2) % 17 < 3 ? 0xf5ebda : row % 3 === 0 ? 0x12489f : 0x1971ce;
      seats.setMatrixAt(
        seats.count,
        matrix.makeTranslation(u, 15.2 + row * 0.43, offset + row * 0.93),
      );
      seats.setColorAt(seats.count++, tint.setHex(color));
    }
  seats.receiveShadow = true;
  side.add(seats);
  return seats;
}
