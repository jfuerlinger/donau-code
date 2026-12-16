import { frontage, hipRoof, type Front } from "./frontage";
import * as T from "three/webgpu";
export type Pt = [number, number];
type Face = [number, number, number][];
export type Model = [string, Pt[][], Face[], Face[]] | [string, Pt[], number];
export interface Data {
  roads: [number, number, Pt[]][];
  green: Pt[][];
  water: Pt[][];
  trees: Pt[];
  tracks: Pt[][];
  tiles: string[];
  heights: number[][];
}
const worker = new Worker(new URL("./loader.ts", import.meta.url), {
  type: "module",
});
const jobs = new Map<string, [(v: any) => void, (e: Error) => void]>();
worker.onmessage = ({ data: { url, value, error } }) => {
  const [ok, fail] = jobs.get(url)!;
  jobs.delete(url);
  if (error) fail(Error(error));
  else ok(value);
};
export function load<V>(url: string) {
  return new Promise<V>((ok, fail) => {
    jobs.set(url, [ok, fail]);
    worker.postMessage(url);
  });
}
export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
export function texture(c: CanvasRenderingContext2D) {
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function trace(c: CanvasRenderingContext2D, p: Pt[]) {
  c.beginPath();
  for (const [x, z] of p) c.lineTo(x, z);
}
export async function landscape(cfg: { id: string; bounds: number[] }) {
  const data = await load<Data>("/" + cfg.id + "/map.bin"),
    [l, t, r, b] = cfg.bounds;
  const cols = data.heights[0].length - 1,
    rows = data.heights.length - 1;
  const height = (x: number, z: number) => {
    const h = data.heights,
      u = T.MathUtils.clamp(
        ((x - l) * cols) / (r - l),
        0,
        h[0].length - 1.0001,
      ),
      v = T.MathUtils.clamp(((z - t) * rows) / (b - t), 0, h.length - 1.0001);
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      d = v - j;
    return a + d <= 1
      ? h[j][i] * (1 - a - d) + a * h[j][i + 1] + d * h[j + 1][i]
      : h[j + 1][i + 1] * (a + d - 1) +
          (1 - d) * h[j][i + 1] +
          (1 - a) * h[j + 1][i];
  };
  const plane = new T.PlaneGeometry(r - l, b - t, cols, rows);
  plane.rotateX(-Math.PI / 2);
  plane.translate((l + r) / 2, 0, (b + t) / 2);
  data.heights.flat().forEach((v, i) => plane.attributes.position.setY(i, v));
  plane.computeVertexNormals();
  const image = new Image();
  image.src = "/" + cfg.id + "/ground.webp";
  await image.decode();
  const c = canvas((r - l) * 2, (b - t) * 2);
  c.scale(2, 2);
  c.translate(-l, -t);
  c.fillStyle = "#bcab98";
  c.fillRect(l, t, r - l, b - t);
  c.globalAlpha = 0.48;
  c.drawImage(image, l, t, r - l, b - t);
  c.globalAlpha = 1;
  for (const p of data.green) {
    trace(c, p);
    c.fillStyle = "#799358bb";
    c.fill();
  }
  for (const p of data.water) {
    trace(c, p);
    c.fillStyle = "#368898";
    c.fill();
  }
  c.lineCap = c.lineJoin = "round";
  for (const layer of [0, 1, 2])
    for (const [w, , p] of data.roads) {
      if (layer === 2 && w < 6) continue;
      trace(c, p);
      c.strokeStyle =
        layer === 0
          ? "#d2c0a9"
          : layer === 1
            ? w < 3
              ? "#ae9280"
              : "#585967"
            : "#f7dda9";
      c.lineWidth = layer === 0 ? w + 0.9 : layer === 1 ? w : 0.28;
      c.setLineDash(layer === 2 ? [3, 5] : []);
      c.stroke();
    }
  c.setLineDash([]);
  for (const p of data.tracks) {
    trace(c, p);
    c.lineWidth = 0.85;
    c.strokeStyle = "#393d4a";
    c.stroke();
    c.lineWidth = 0.4;
    c.strokeStyle = "#ab9a8b";
    c.stroke();
  }
  const ground = new T.Mesh(
    plane,
    new T.MeshLambertMaterial({ map: texture(c) }),
  );
  return { data, height, ground, image };
}
export type Land = Awaited<ReturnType<typeof landscape>>;
export function facades() {
  const c = canvas(256, 256);
  c.fillStyle = "#fff9eb";
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#dccdc5";
  c.fillRect(0, 240, 256, 16);
  c.fillStyle = "#a18b84";
  c.fillRect(52, 43, 154, 144);
  const gradient = c.createLinearGradient(0, 46, 0, 183);
  gradient.addColorStop(0, "#282c43");
  gradient.addColorStop(1, "#758ca4");
  c.fillStyle = gradient;
  c.fillRect(60, 50, 139, 130);
  c.fillStyle = "#e0d6cf";
  c.fillRect(125, 50, 6, 130);
  c.fillRect(60, 88, 139, 6);
  c.fillStyle = "#fff";
  c.fillRect(42, 183, 170, 7);
  return new T.MeshLambertMaterial({
    map: texture(c),
    side: T.DoubleSide,
    vertexColors: true,
  });
}
export class Batch {
  pos: number[] = [];
  rgb: number[] = [];
  uv: number[] = [];
  face(
    v: Face,
    wall: boolean,
    col: T.Color,
    scale: number,
    offset = 0,
    base = 0,
    height = 34,
    axis?: Pt,
  ) {
    const [x, z] = v[0];
    let dx = 0,
      dz = 0;
    if (axis) [dx, dz] = axis;
    else if (wall)
      for (const p of v) {
        dx = p[0] - x;
        dz = p[1] - z;
        if (dx || dz) break;
      }
    const n = Math.hypot(dx, dz) || 1;
    const pts = v.map(
      ([a, b, y]) =>
        new T.Vector2(
          wall ? ((a - x) * dx + (b - z) * dz) / n : a,
          wall ? y : b,
        ),
    );
    for (const tri of T.ShapeUtils.triangulateShape(pts, []))
      for (const i of tri) {
        const [a, b, y] = v[i];
        this.pos.push(a / 10, y / 10, b / 10);
        this.rgb.push(col.r, col.g, col.b);
        this.uv.push(
          wall ? pts[i].x / scale + offset : 0,
          wall ? (y - base) / height : 0,
        );
      }
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    for (const [name, arr, size] of [
      ["position", this.pos, 3],
      ["color", this.rgb, 3],
      ["uv", this.uv, 2],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(arr, size));
    g.computeVertexNormals();
    return new T.Mesh(g, material);
  }
}
export function buildings(
  records: Model[],
  land: Land,
  mat: T.Material,
  skip: (x: number, z: number) => boolean,
) {
  const batch = new Batch(),
    far = new Batch(),
    blocks: Pt[][] = [],
    fronts: Front[] = [];
  const ranges: [
    row: number,
    face: number,
    start: number,
    end: number,
    front: number,
  ][] = [];
  for (const [row, m] of records.entries()) {
    let ground: Pt[][], walls: Face[], roofs: Face[];
    if (m.length === 3) {
      const p = m[1].map(([x, z]) => [x * 10, z * 10] as Pt),
        y = land.height(...m[1][0]) * 10;
      ground = [p];
      walls = [];
      const top = y + m[2] * 10,
        rise = Math.min(25, m[2] * 2.4);
      const hip =
        m[2] > 5 &&
        m[2] < 19 &&
        !["industrial", "office", "commercial"].includes(m[0])
          ? hipRoof(p, top, rise)
          : undefined;
      const eaves: Face = p.map(([x, z]) => [x, z, hip ? top - rise : top]);
      roofs = hip ?? [eaves];
      p.forEach(([x, z], i) => {
        const j = (i + 1) % p.length;
        walls.push([[x, z, y - 18], [...p[j], y - 18], eaves[j], eaves[i]]);
      });
    } else [, ground, walls, roofs] = m;
    const p = ground[0],
      x = p.reduce((a, v) => a + v[0], 0) / p.length / 10,
      z = p.reduce((a, v) => a + v[1], 0) / p.length / 10;
    if (skip(x, z)) continue;
    for (const poly of ground)
      blocks.push(poly.map(([u, v]) => [u / 10, v / 10]));
    const seed = Math.floor(Math.abs(x * 31 + z)),
      glass = ["office", "commercial", "industrial"].includes(m[0]);
    const tint = new T.Color(
        glass
          ? 0xadcee2
          : [
              0xffdca1, 0xeead8b, 0xf7eedf, 0xd88777, 0xacc7c0, 0xe7d2be,
              0xd7b477,
            ][seed % 7],
      ),
      roof = new T.Color([0x84535a, 0x59596b, 0x995550, 0x586678][seed % 4]);
    const high = roofs.reduce(
      (h, f) => f.reduce((a, v) => Math.max(a, v[2]), h),
      -Infinity,
    );
    const outline = ground.reduce((a, b) => (a.length > b.length ? a : b));
    if (high > land.height(x, z) * 10 + 34) {
      const simple = outline.filter(
        (_, i) => i % Math.max(1, Math.floor(outline.length / 10)) === 0,
      );
      far.face(
        simple.map(([u, v]) => [u, v, high]),
        false,
        roof,
        1,
      );
      simple.forEach(([a, b], i) => {
        const [u, v] = simple[(i + 1) % simple.length];
        const low = land.height(x, z) * 10 - 35;
        far.face(
          [
            [a, b, low],
            [u, v, low],
            [u, v, high],
            [a, b, high],
          ],
          true,
          tint,
          35,
        );
      });
    }
    const groundLevel = land.height(x, z) * 10;
    let face = 0;
    for (const f of walls) {
      const start = batch.pos.length / 3;
      const built = frontage(f, ground, land.height, seed, m[0]);
      if (built) {
        const { grid, offset } = built;
        fronts.push(grid);
        batch.face(
          f,
          true,
          tint,
          (10 * grid.width) / grid.columns,
          offset + (seed % 4),
          grid.base * 10,
          grid.storey * 10,
          built.axis,
        );
      } else
        batch.face(
          f,
          true,
          tint,
          glass ? 22 : 30 + (seed % 9),
          seed % 4,
          groundLevel,
        );
      if (m.length === 4)
        ranges.push([
          row,
          face++,
          start,
          batch.pos.length / 3,
          built ? fronts.length - 1 : -1,
        ]);
    }
    for (const f of roofs) {
      const start = batch.pos.length / 3;
      if (f.some(([a, b, h]) => h / 10 > land.height(a / 10, b / 10) + 2))
        batch.face(f, false, roof, 1);
      if (m.length === 4)
        ranges.push([row, face++, start, batch.pos.length / 3, -1]);
    }
  }
  return { mesh: batch.mesh(mat), lod: far.mesh(mat), blocks, fronts, ranges };
}
