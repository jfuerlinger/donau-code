import { group, bake, part } from "../../packages/engine/models";
import type * as T from "three/webgpu";
import type { Land } from "../../packages/engine/geo";
export function bridges(root: T.Group, land: Land) {
  const arch = group(root, -94, 0, -662);
  arch.rotation.y = -0.606;
  for (const v of [-10, 10]) {
    for (let k = -1; k <= 1; k++) {
      for (let j = 0; j < 20; j++) {
        const u = j / 20,
          h = 24 * Math.sin(u * Math.PI),
          next = 24 * Math.sin((u + 0.05) * Math.PI);
        part(
          arch,
          0xd0d5d4,
          k * 126 - 59.85 + j * 6.3,
          11 + (h + next) / 2,
          v,
          Math.hypot(6.3, next - h) + 0.15,
          1.22,
          1.18,
        ).rotation.z = Math.atan2(next - h, 6.3);
        if (h > 1 && j % 2 === 0)
          part(
            arch,
            0x899aa9,
            k * 126 - 63 + j * 6.3,
            11 + h / 2,
            v,
            0.23,
            h,
            0.23,
          );
      }
    }
    part(arch, 0x343d51, 0, 10.7, v, 400, 1.8, 0.65);
  }
  bake(arch);
  const p = group(root, 106, 0, -977);
  p.rotation.y = -0.7;
  part(p, 0xb7b8b2, 0, 43, 0, 4, 79, 6);
  for (let j = 0; j < 4; j++)
    for (const d of [-1, 1]) {
      const length = 53 + j * 23,
        h = 44 + j * 8;
      part(
        p,
        0xcac9cb,
        d * length * 0.5,
        11 + h * 0.5,
        0,
        Math.hypot(length, h),
        0.56,
        0.67,
      ).rotation.z = -d * Math.atan2(h, length);
    }
  bake(p);
  const street = group(root);
  for (const [w, , pts] of land.data.roads) {
    if (w < 6) continue;
    for (let j = 1; j < pts.length; j++) {
      const [a, b] = pts[j - 1],
        [u, v] = pts[j],
        len = Math.hypot(u - a, v - b);
      for (let f = 14; f < len; f += 39) {
        const x = a + ((u - a) * f - (v - b) * (w * 0.5 + 0.7)) / len,
          z = b + ((v - b) * f + (u - a) * (w * 0.5 + 0.7)) / len;
        if (
          Math.hypot(x - 200, z + 650) > 470 &&
          Math.hypot(x + 850, z - 300) > 420
        )
          continue;
        const y = land.height(x, z);
        part(street, 0x41465b, x, y + 3.4, z, 0.15, 6.8, 0.15);
        part(street, 0x394659, x, y + 6.8, z, 1.55, 0.18, 0.51);
        part(street, 0xffdb9c, x, y + 6.68, z, 1.43, 0.08, 0.42);
      }
    }
  }
  bake(street);
}
