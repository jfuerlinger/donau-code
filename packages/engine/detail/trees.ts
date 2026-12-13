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
