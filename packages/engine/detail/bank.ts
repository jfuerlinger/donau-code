import * as T from "three/webgpu";
import type { Land, Pt } from "../geo";
import type { Surface } from "./surfaces";

// The terrain is cut at the shoreline. Connect that cut to the river bed.
// Subdivide to follow the same height triangles as the ground and footpaths.
export function embankment(
  land: Land,
  bounds: number[],
  level: number,
  wall: Surface,
) {
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [];
  const [l, t, r, b] = bounds;
  function vertex([x, z]: Pt, h: number, u: number) {
    positions.push(x, h, z);
    uv.push(u / 4, h / 4);
    const light = T.MathUtils.clamp((h - level) * 0.32 + 0.22, 0.15, 1);
    colors.push(0.48 * light, 0.52 * light, 0.55 * light);
  }
  for (const ring of land.data.water) {
    let d = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [x1, z1] = ring[(i + 1) % ring.length];
      if (
        (x === x1 && (x === l || x === r)) ||
        (z === z1 && (z === t || z === b))
      )
        continue;
      const length = Math.hypot(x1 - x, z1 - z);
      const n = Math.ceil(length / 2);
      const point = (k: number): Pt => [
        x + ((x1 - x) * k) / n,
        z + ((z1 - z) * k) / n,
      ];
      for (let k = 0; k < n; k++) {
        const a = point(k),
          c = point(k + 1),
          ha = land.height(...a) + 0.15,
          hc = land.height(...c) + 0.15;
        const end = d + length / n;
        vertex(a, ha, d);
        vertex(c, hc, end);
        vertex(c, level - 0.5, end);
        vertex(c, level - 0.5, end);
        vertex(a, level - 0.5, d);
        vertex(a, ha, d);
        d = end;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      ...wall,
      side: T.DoubleSide,
      vertexColors: true,
    }),
  );
}
