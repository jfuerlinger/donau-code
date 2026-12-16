import * as T from "three/webgpu";
import type { Front } from "../frontage";
import type { Land } from "../geo";
import type { stream } from "../tiles";

// Local +Z points into the street. Reuse the same three instance buffers
// as tiles arrive and the floating origin moves through the neighbourhood.
export function streetscape(
  root: T.Object3D,
  tiles: ReturnType<typeof stream>,
  land: Land,
) {
  const material = new T.MeshStandardMaterial({ roughness: 0.72 });
  function pool(geometry: T.BufferGeometry, size: number) {
    const mesh = new T.InstancedMesh(geometry, material, size);
    mesh.setColorAt(0, new T.Color());
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  }
  const arc = new T.Shape();
  arc.absarc(0, 0, 1, 0, Math.PI, false);
  arc.absarc(0, 0, 0.79, Math.PI, 0, true);
  arc.closePath();
  const boxes = pool(new T.BoxGeometry(), 22000);
  const arches = pool(
    new T.ExtrudeGeometry(arc, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 10,
    }),
    180,
  );
  const leaves = pool(new T.IcosahedronGeometry(1, 0), 1200);
  const pools = [boxes, arches, leaves];
  const part = new T.Object3D(),
    color = new T.Color();
  const iron = 0x293339,
    stone = 0xb3a99a,
    brass = 0xcfa45c;
  let px = Infinity,
    pz = Infinity,
    keys = "";
  function decorate(f: Front, dist: number, along: number) {
    const {
      x,
      z,
      dx,
      dz,
      width,
      base,
      floors,
      storey: h,
      columns: n,
      seed,
      style,
    } = f;
    const yaw = -Math.atan2(dz, dx),
      w = width / n,
      top = base + floors * h;
    const trim = [0xffe6bc, 0xe9ddd2, 0xf5eddb, 0xd1c8b3][seed % 4];
    const accent = [
      0x235653, 0x904034, 0x3c5965, 0xa45b2d, 0x5d3340, 0x344c39, 0x365985,
    ][seed % 7];
    const modern = style === 3;
    const near = dist < 54;
    function put(
      u: number,
      y: number,
      d: number,
      a: number,
      b: number,
      c: number,
      tint: number,
      rx = 0,
      rz = 0,
      mesh = boxes,
    ) {
      if (mesh.count >= mesh.instanceMatrix.count) return;
      part.position.set(x + dx * u - dz * d, y, z + dz * u + dx * d);
      part.rotation.set(rx, yaw, rz, "YXZ");
      part.scale.set(a, b, c);
      part.updateMatrix();
      mesh.setMatrixAt(mesh.count, part.matrix);
      mesh.setColorAt(mesh.count++, color.setHex(tint));
    }
    put(0, base - 0.17, 0.04, width, 1.08, 0.15, modern ? iron : stone);
    put(0, top - 0.24, 0.12, width + 0.18, 0.19, 0.3, modern ? iron : trim);
    put(0, top - 0.07, 0.19, width + 0.42, 0.15, 0.46, modern ? accent : trim);
    if (floors > 1)
      put(0, base + h - 0.08, 0.09, width, 0.21, 0.23, modern ? iron : trim);
    if (dist > 100) return;
    const door = seed % n;
    const bay = n >= 3 ? 1 + (seed % (n - 2)) : -1;
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * w - width * 0.5;
      if (Math.abs(along - u) > 103) continue;
      if (modern || (style === 0 && j % 3 === 0)) {
        put(
          u - w * 0.5 + 0.09,
          (base + top) / 2,
          0.1,
          0.18,
          top - base,
          0.28,
          modern ? iron : trim,
        );
      }
      if (dist > 83) continue;
      const ground = land.height(
        x + dx * u - dz * 0.45,
        z + dz * u + dx * 0.45,
      );
      const doorH = base + h * 0.89 - ground;
      const historic = style < 2;
      const shop = style !== 3 && n >= 3 && floors > 1 && seed % 5 !== 0;
      if (doorH > 2 && doorH < 4.6 && (j === door || shop)) {
        const arch = historic && j === door && doorH > 2.42;
        const a = shop && j !== door ? w * 0.92 : Math.min(w * 0.9, 2.65);
        const b = arch ? doorH - 0.56 : doorH;
        put(u, ground + doorH * 0.5, 0.035, a, doorH, 0.09, accent);
        put(u, ground + b * 0.54, 0.093, a * 0.87, b * 0.9, 0.05, 0x1b2c33);
        put(u, ground + b * 0.58, 0.133, 0.067, b * 0.86, 0.045, accent);
        put(u, ground + b * 0.78, 0.135, a * 0.96, 0.083, 0.05, accent);
        if (near && j !== door) {
          for (const t of [-1, 1]) {
            put(
              u + t * a * 0.19,
              ground + b * 0.61,
              0.128,
              a * 0.26,
              b * 0.025,
              0.019,
              brass,
            );
            put(
              u + t * a * 0.19,
              ground + b * 0.41,
              0.129,
              a * 0.16,
              b * 0.24,
              0.021,
              accent,
            );
          }
        }
        if (arch) {
          put(u, ground + b, 0.07, a * 0.54, 0.69, 0.19, trim, 0, 0, arches);
          put(u, ground + b + 0.63, 0.2, 0.26, 0.27, 0.25, trim);
        }
        for (const s of [-1, 1]) {
          put(
            u + s * a * 0.484,
            ground + b / 2,
            0.138,
            a * 0.115,
            b,
            0.21,
            arch ? trim : accent,
          );
          if (j === door) {
            put(
              u + s * a * 0.216,
              ground + b * 0.21,
              0.136,
              a * 0.36,
              b * 0.27,
              0.045,
              accent,
            );
            put(u + s * 0.114, ground + 1, 0.18, 0.036, 0.47, 0.074, brass);
          }
        }
        if (j === door) {
          for (let k = 0; k < 2; k++)
            put(
              u,
              ground + 0.125 * k,
              0.26 + 0.29 * (1 - k),
              a + 0.36 - 0.14 * k,
              0.23,
              0.49,
              stone,
            );
          if (!historic) put(u, ground + b, 0.55, a + 0.6, 0.14, 1.26, iron);
        } else {
          const stripes = near && seed % 3 !== 0 ? 9 : 1;
          for (let r = 0; r < stripes; r++) {
            const center = u + w * ((r + 0.5) / stripes - 0.5),
              tint = r % 2 ? trim : accent;
            put(
              center,
              ground + doorH - 0.14,
              0.54,
              w / stripes,
              0.067,
              1.22,
              tint,
              0.32,
            );
            put(
              center,
              ground + doorH - 0.42,
              1.1,
              w / stripes,
              0.2,
              0.06,
              tint,
            );
          }
        }
      }
      for (let i = 1; i < floors; i++) {
        const y = base + i * h;
        if (modern) {
          if (j === 0) put(0, y + 0.08, 0.08, width, 0.19, 0.24, iron);
          if ((j + seed) % 4 === 1)
            put(u + w * 0.38, y + h / 2, 0.3, 0.11, h, 0.65, accent);
          if (near && (i + seed) % 3 === 1)
            put(u, y + h * 0.86, 0.24, w, 0.082, 0.55, stone);
          continue;
        }
        const sill = y + h * 0.16,
          head = y + h * 0.84;
        if (style === 0 && j === bay && i < 6) {
          // Three glazed sides and a stepped cap on a projecting bay.
          put(u, y + h / 2, 0.39, w * 0.83, h, 0.83, trim);
          put(u, y + h * 0.52, 0.42, w * 0.851, h * 0.62, 0.84, 0x304350);
          for (const s of [-1, 1]) {
            put(u + s * w * 0.394, y + h * 0.5, 0.795, 0.13, h, 0.15, trim);
            put(
              u + s * w * 0.151,
              y + h * 0.5,
              0.85,
              0.063,
              h * 0.63,
              0.06,
              trim,
            );
          }
          if (i === 1) {
            for (const sign of [-1, 1])
              put(
                u + sign * 0.29 * w,
                y - 0.21,
                0.38,
                0.2,
                0.17,
                1.05,
                trim,
                -0.58,
              );
          }
          put(u, y + 0.08, 0.48, w * 0.91, 0.18, 1.04, trim);
          put(u, y + h * 0.68, 0.84, w * 0.81, 0.095, 0.075, trim);
          if (i === floors - 1 || i === 5)
            put(u, y + h - 0.05, 0.53, w * 0.94, 0.2, 1.11, iron, 0.12);
          continue;
        }
        put(u, sill, 0.09, w * 0.71, 0.117, 0.26, trim);
        if (style === 2 && (j + seed) % 3 !== 1 && i <= 7) {
          put(u, y + 0.07, 0.51, w * 0.98, 0.18, 1.14, trim);
          put(u, y + 1.12, 1.023, w * 0.95, 0.072, 0.077, iron);
          put(u, y + 0.33, 1.023, w * 0.95, 0.049, 0.06, iron);
          for (const s of [-1, 1]) {
            put(u + s * w * 0.466, y + 1.12, 0.51, 0.066, 0.075, 1.06, iron);
            put(u + s * w * 0.466, y + 0.63, 1.024, 0.071, 1, 0.072, iron);
          }
          if (near)
            for (let k = 1; k < 11; k++)
              put(
                u + w * 0.093 * (k - 5.5),
                y + 0.64,
                1.02,
                0.032,
                0.98,
                0.035,
                iron,
              );
          if ((seed + i + j) % 3 === 1) {
            put(u, y + 0.98, 1.118, w * 0.49, 0.22, 0.23, 0x9c5037);
            for (let k = -1; k <= 1; k++)
              put(
                u + k * 0.47,
                y + 1.14,
                1.12,
                0.38,
                0.26,
                0.25,
                k === 0 ? 0x688644 : 0x435f30,
                0,
                0,
                leaves,
              );
          }
        } else if (style === 1 && near) {
          for (const s of [-1, 1]) {
            put(
              u + s * w * 0.393,
              y + h * 0.5,
              0.075,
              w * 0.149,
              h * 0.66,
              0.105,
              accent,
            );
            for (const q of [-1, 1])
              put(
                u + s * w * 0.393,
                y + h * 0.5 + q * h * 0.22,
                0.14,
                w * 0.15,
                0.075,
                0.039,
                iron,
              );
          }
        } else if (style === 0) {
          if (near) {
            for (const sign of [-1, 1])
              put(
                u + sign * w * 0.32,
                y + h / 2,
                0.055,
                0.103,
                h * 0.71,
                0.16,
                trim,
              );
          }
          put(u, head + 0.13, 0.118, w * 0.75, 0.112, 0.29, trim);
          if (i === 1)
            for (const s of [-1, 1])
              put(
                u + s * w * 0.179,
                head + 0.29,
                0.13,
                w * 0.387,
                0.12,
                0.29,
                trim,
                0,
                -s * 0.245,
              );
        }
      }
    }
  }
  return (x: number, z: number) => {
    const moved = Math.hypot(x - px, z - pz) > 11;
    if (!moved && tiles.pending.size) return;
    const next = tiles.revision + "|" + Array.from(tiles.loaded.keys()).join();
    if (!moved && keys === next) return;
    keys = next;
    px = x;
    pz = z;
    for (const pool of pools) pool.count = 0;
    const list: { f: Front; dist: number; along: number }[] = [];
    for (const tile of tiles.loaded.values()) {
      if (!tile.mesh.visible) continue;
      for (const f of tile.fronts) {
        const vx = x - f.x,
          vz = z - f.z;
        const d = vz * f.dx - vx * f.dz,
          along = vx * f.dx + vz * f.dz;
        if (d < -4 || d > 127) continue;
        const dist = Math.hypot(d, Math.max(0, Math.abs(along) - f.width / 2));
        if (dist < 127) list.push({ f, dist, along });
      }
    }
    list.sort((a, b) => a.dist - b.dist);
    for (const { f, dist, along } of list) {
      if (boxes.count >= boxes.instanceMatrix.count) break;
      decorate(f, dist, along);
    }
    for (const mesh of pools) {
      if (!mesh.count) continue;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor!]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, mesh.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  };
}
