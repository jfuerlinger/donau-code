import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvas, texture } from "../geo";
import type { trees } from "../models";

// Build one reusable canopy from the photographed branch, with a denser core.
export function canopy(
  { leaves, trunks }: ReturnType<typeof trees>,
  branch: T.Texture,
  alpha: T.Texture,
) {
  const twig = canvas(208, 512),
    crown = canvas(1024, 1024);
  twig.drawImage(branch.image as HTMLImageElement, 0, 0, 512, 512);
  const matte = canvas(208, 512);
  matte.drawImage(alpha.image as HTMLImageElement, 0, 0, 512, 512);
  const data = twig.getImageData(0, 0, 208, 512),
    opacity = matte.getImageData(0, 0, 208, 512);
  for (let i = 0; i < data.data.length; i += 4)
    data.data[i + 3] = opacity.data[i];
  twig.putImageData(data, 0, 0);
  let seed = 381;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 610; i++) {
    const a = i * 2.4,
      r = Math.sqrt(rand()) * 361;
    crown.save();
    crown.translate(512 + r * Math.sin(a), 512 + r * Math.cos(a));
    crown.rotate(a + rand() * 2);
    const h = 140 + rand() * 140;
    crown.drawImage(twig.canvas, -h * 0.21, -h * 0.5, h * 0.42, h);
    crown.restore();
  }
  const map = texture(crown);
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.32,
    color: new T.Color(4.5, 4.2, 3.8),
  });
  const geo = mergeGeometries(
    [0, 1, 2].map((i) =>
      new T.PlaneGeometry(2.31, 2.28)
        .rotateX(i * 0.21 - 0.21)
        .rotateY((i * Math.PI) / 3),
    ),
  );
  // Orient normals upwards on both sides to soften the seams across the planes.
  const normal = geo.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  leaves.geometry.dispose();
  (leaves as T.InstancedMesh).geometry = geo;
  leaves.material = material;
  leaves.castShadow = true;
  trunks.castShadow = true;
}

// A small reusable patch of tapered blades. Use a fixed world grid, so blades
// stay put when the local street texture moves.
export function verges(
  land: import("../geo").Land,
  exclude?: (x: number, z: number) => boolean,
) {
  const pos: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.024 * i,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const h = 0.044 + 0.056 * Math.cos(4 * a) ** 2;
    pos.push(
      x - 0.011,
      -0.015,
      z - 0.006,
      x + 0.011,
      -0.015,
      z + 0.006,
      x + 0.027 + Math.sin(a) * 0.026,
      h,
      z + 0.029,
    );
    colors.push(0.28, 0.29, 0.12, 0.28, 0.29, 0.12, 0.97, 0.97, 0.54);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.InstancedMesh(
    geo,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    12000,
  );
  mesh.count = 0;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const stamp = new T.Object3D(),
    tint = new T.Color();
  const grid = document.createElement("canvas");
  grid.width = grid.height = 384;
  const field = grid.getContext("2d", { willReadFrequently: true })!;
  let previous = "";
  function refresh(
    c: CanvasRenderingContext2D,
    x: number,
    z: number,
    cx: number,
    cz: number,
  ) {
    const mx = Math.round(x / 10) * 10,
      mz = Math.round(z / 10) * 10;
    if (previous === mx + "," + mz) return;
    previous = mx + "," + mz;
    field.drawImage(c.canvas, 0, 0, 384, 384);
    const mask = field.getImageData(0, 0, 384, 384).data;
    mesh.count = 0;
    for (let i = -54; i < 54; i++)
      for (let j = -54; j < 54; j++) {
        const a = mx * 3 + i,
          b = mz * 3 + j;
        let seed = (Math.imul(a, 198347) ^ Math.imul(b, 83713)) >>> 0;
        const rand = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const u = (a + rand()) / 3,
          v = (b + rand()) / 3;
        const k =
          (Math.floor((u - cx + 48) * 4) +
            384 * Math.floor((v - cz + 48) * 4)) *
          4;
        if (mask[k] + mask[k + 1] + mask[k + 2] > 0 || exclude?.(u, v))
          continue;
        const h = land.height(u, v);
        const scale = 0.48 + rand() * 0.65;
        stamp.position.set(u, h - 0.01, v);
        stamp.rotation.y = rand() * Math.PI * 2;
        stamp.scale.set(1, scale, 1);
        stamp.updateMatrix();
        mesh.setMatrixAt(mesh.count, stamp.matrix);
        mesh.setColorAt(
          mesh.count++,
          tint.setRGB(0.54, 0.65, 0.41).multiplyScalar(0.53 + rand() * 0.87),
        );
      }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, refresh };
}
