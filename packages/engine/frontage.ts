import type { Pt } from "./geo";
type Face = [number, number, number][];

// Input coordinates are quantized decimetres. Keep all design decisions in
// metres so that a row of balconies and its window texture share one grid.
export interface Front {
  x: number;
  z: number;
  dx: number;
  dz: number;
  width: number;
  base: number;
  floors: number;
  storey: number;
  columns: number;
  seed: number;
  style: number;
}
function inside(x: number, z: number, ring: Pt[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}
export function frontage(
  face: Face,
  ground: Pt[][],
  heightAt: (x: number, z: number) => number,
  seed: number,
  use: string,
) {
  const [x0, z0] = face[0];
  // Short survey edges amplify centimetre-scale rounding. Use the farthest point.
  const end = face.reduce((best, p) =>
    Math.hypot(p[0] - x0, p[1] - z0) > Math.hypot(best[0] - x0, best[1] - z0)
      ? p
      : best,
  );
  if (end === face[0]) return;
  const len = Math.hypot(end[0] - x0, end[1] - z0);
  let dx = (end[0] - x0) / len,
    dz = (end[1] - z0) / len;
  let min = Infinity,
    max = -Infinity,
    bottom = Infinity;
  for (const [x, z, y] of face) {
    if (Math.abs((x - x0) * dz - (z - z0) * dx) > 2) return;
    const u = (x - x0) * dx + (z - z0) * dz;
    min = Math.min(min, u);
    max = Math.max(max, u);
    bottom = Math.min(bottom, y);
  }
  const width = (max - min) / 10;
  const x = (x0 + dx * (min + max) * 0.5) / 10,
    z = (z0 + dz * (min + max) * 0.5) / 10;
  const level = heightAt(x, z);
  if (width < 3.6 || bottom / 10 > level + 1.65) return;
  let left = -Infinity,
    right = -Infinity;
  for (const [x, z, y] of face) {
    const u = (x - x0) * dx + (z - z0) * dz;
    if (u < min + 1) left = Math.max(left, y);
    if (u > max - 1) right = Math.max(right, y);
  }
  const base = Math.max(bottom / 10, level),
    height = Math.min(left, right) / 10 - base;
  if (height < 2.8 || height > 140) return;
  // City models often split a single footprint into multiple ground faces.
  if (ground.some((ring) => inside(x * 10 - dz * 4, z * 10 + dx * 4, ring))) {
    dx = -dx;
    dz = -dz;
  }
  const style =
    ["office", "commercial", "industrial"].includes(use) || height > 30
      ? 3
      : seed % 4;
  const floors = Math.max(1, Math.round(height / (style === 3 ? 3.6 : 3.28)));
  const columns = Math.max(
    1,
    Math.round(width / (style === 3 ? 2.36 : 3.16 + (seed % 4) * 0.14)),
  );
  return {
    grid: {
      x,
      z,
      dx,
      dz,
      width,
      base,
      floors,
      storey: height / floors,
      columns,
      seed,
      style,
    },
    axis: [end[0] - x0, end[1] - z0] as Pt,
    offset: -min / ((width * 10) / columns),
  };
}

// Hip roofs only for rectangular infill without source roof geometry.
export function hipRoof(
  ring: Pt[],
  top: number,
  rise: number,
): Face[] | undefined {
  if (ring.length !== 4) return;
  const side = (i: number) =>
    Math.hypot(
      ring[i][0] - ring[(i + 1) % 4][0],
      ring[i][1] - ring[(i + 1) % 4][1],
    );
  const k = side(0) >= side(1) ? 0 : 1;
  const a = side(k),
    b = side(k + 1);
  if (
    b < 35 ||
    a > 410 ||
    Math.abs(side(k + 2) - a) > 3 ||
    Math.abs(side((k + 3) % 4) - b) > 3
  )
    return;
  const [v, w, h, j] = Array.from({ length: 4 }, (_, i) => ring[(i + k) % 4]);
  if (
    Math.abs((w[0] - v[0]) * (j[0] - v[0]) + (w[1] - v[1]) * (j[1] - v[1])) >
    a * b * 0.09
  )
    return;
  const low: Face = [v, w, h, j].map(([x, z]) => [x, z, top - rise]);
  const ridge = (f: number): Face[number] => [
    v[0] + (j[0] - v[0]) * 0.5 + f * (w[0] - v[0]),
    v[1] + (j[1] - v[1]) * 0.5 + f * (w[1] - v[1]),
    top,
  ];
  const a1 = ridge((0.32 * b) / a),
    b1 = ridge(1 - (0.32 * b) / a);
  return [
    [low[0], low[1], b1, a1],
    [low[1], low[2], b1],
    [low[2], low[3], a1, b1],
    [low[3], low[0], a1],
  ];
}
