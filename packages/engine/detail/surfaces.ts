import * as T from "three/webgpu";
import {
  transformNormalToView,
  mix,
  normalMap,
  positionLocal,
  texture,
  uv,
  vec2,
  vec3,
  smoothstep,
  time,
} from "three/tsl";
import { canvas, trace, type Land } from "../geo";

export type Surface = {
  map: T.Texture;
  normalMap: T.Texture;
  roughnessMap: T.Texture;
};
export async function picture(name: string, srgb = true) {
  const tex = await new T.TextureLoader().loadAsync("/detail/" + name);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export async function surface(id: string): Promise<Surface> {
  const [map, normalMap, roughnessMap] = await Promise.all([
    picture(id + ".webp"),
    picture(id + "-n.webp", false),
    picture(id + "-r.webp", false),
  ]);
  return { map, normalMap, roughnessMap };
}

// R = asphalt, G = paving, B = water. Lane paint combines red and green.
function coverage(land: Land, bounds: number[]) {
  const [l, t, r, b] = bounds,
    c = canvas((r - l) * 2, (b - t) * 2);
  c.scale(2, 2);
  c.translate(-l, -t);
  c.fillStyle = "#000";
  c.fillRect(l, t, r - l, b - t);
  for (const p of land.data.water) {
    trace(c, p);
    c.fillStyle = "#0000ff";
    c.fill();
  }
  c.lineCap = c.lineJoin = "round";
  for (let i = 0; i < 3; i++)
    for (const [w, , p] of land.data.roads) {
      if (i === 2 && w < 6) continue;
      trace(c, p);
      c.lineWidth = i === 0 ? w + 1.6 : i === 1 ? w : 0.38;
      c.strokeStyle =
        i === 0 || w < 3 ? "#00ff00" : i === 1 ? "#ff0000" : "#ffff00";
      c.setLineDash(i === 2 ? [3, 5] : []);
      c.stroke();
    }
  c.setLineDash([]);
  for (const p of land.data.tracks) {
    trace(c, p);
    c.strokeStyle = "#ff0000";
    c.lineWidth = 1.6;
    c.stroke();
    c.strokeStyle = "#00ff00";
    c.lineWidth = 0.89;
    c.stroke();
  }
  const texture = new T.CanvasTexture(c.canvas);
  texture.anisotropy = 4;
  return texture;
}

export function terrain(
  land: Land,
  bounds: number[],
  road: Surface,
  grass: Surface,
  paving: Surface,
) {
  const mat = new T.MeshStandardNodeMaterial();
  const layer = coverage(land, bounds);
  const mask = texture(layer, uv());
  const xz = positionLocal.xz.mul(vec2(1, -1));
  const asphalt = smoothstep(0.32, 0.68, mask.r);
  const stone = smoothstep(0.28, 0.65, mask.g);
  const paint = smoothstep(0.14, 0.66, mask.r.mul(mask.g));
  const water = smoothstep(0.3, 0.72, mask.b);
  const street = xz.div(4.04),
    block = xz.div(2.4),
    lawn = xz.div(2.75);
  const ortho = new T.Texture(land.image);
  ortho.colorSpace = T.SRGBColorSpace;
  ortho.needsUpdate = true;
  const base = texture(ortho, uv()).rgb;
  const soil = texture(grass.map, lawn)
    .rgb.mul(vec3(0.64, 1.05, 0.63))
    .mul(base.add(0.65));
  const sidewalk = texture(paving.map, block).rgb.mul(1.45);
  const tar = texture(road.map, street).rgb.mul(0.69);
  const color = mix(mix(soil, sidewalk, stone), tar, asphalt);
  const stripe = mix(color, vec3(0.76, 0.73, 0.61), paint);
  const ripples = texture(
    road.normalMap,
    xz.mul(vec2(0.042, 0.18)).add(time.mul(0.018)),
  ).rgb;
  mat.colorNode = mix(stripe, vec3(0.024, 0.108, 0.13), water);
  const ground = mix(
    texture(grass.normalMap, lawn).rgb,
    texture(paving.normalMap, block).rgb,
    stone,
  );
  const normals = mix(ground, texture(road.normalMap, street).rgb, asphalt);
  // Keep the water reflection level where the height grid ramps onto a bridge.
  const wave = ripples.rg.sub(0.5).mul(vec2(0.12, 0.31));
  const riverNormal = transformNormalToView(
    vec3(wave.x, 1, wave.y).normalize(),
  );
  mat.normalNode = mix(
    normalMap(normals, vec2(0.78, 0.78)),
    riverNormal,
    water,
  ).normalize();
  const rough = mix(
    texture(grass.roughnessMap, lawn).g,
    texture(paving.roughnessMap, block).g,
    stone,
  );
  mat.roughnessNode = mix(
    mix(rough, texture(road.roughnessMap, street).g.mul(0.78), asphalt).clamp(
      0.37,
      1,
    ),
    0.28,
    water,
  );
  mat.metalnessNode = water.mul(0.34);
  return { mat, layer, ortho };
}

export function facade(wall: Surface, sky: T.Texture) {
  const w = 2048,
    c = canvas(w, w),
    gloss = canvas(w, w);
  c.drawImage(wall.map.image as HTMLImageElement, 0, 0, w, w);
  c.fillStyle = "#fffcf4b0";
  c.fillRect(0, 0, w, w);
  gloss.fillStyle = "#00f400";
  gloss.fillRect(0, 0, w, w);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      const n = row * 4 + col,
        x = col * 512,
        y = row * 512;
      c.save();
      c.translate(x, y);
      c.fillStyle = "#65534932";
      c.fillRect(0, 468, 512, 5);
      c.fillStyle = "#fff9eb";
      c.fillRect(0, 473, 512, 5);
      c.fillStyle = "#c2b9b0";
      c.fillRect(88, 69, 336, 356);
      c.fillStyle = "#867567";
      c.fillRect(96, 75, 320, 350);
      c.fillStyle = "#f0ece1";
      c.fillRect(105, 92, 302, 330);
      for (let i = 0; i < 2; i++) {
        const a = 116 + i * 145;
        c.fillStyle = "#25343f";
        c.fillRect(a, 100, 135, 308);
        c.drawImage(
          sky.image as HTMLImageElement,
          (n * 137 + i * 68) % 765,
          157,
          90,
          170,
          a + 4,
          104,
          127,
          300,
        );
        c.fillStyle = n % 5 === 1 ? "#6a432ae2" : "#141f2ec9";
        c.fillRect(a + 4, 104, 127, 300);
        if (n % 4 === 0) {
          for (let q = 0; q < 14; q++) {
            c.fillStyle = q % 2 ? "#ddd4bc6b" : "#ede7d59e";
            c.fillRect(a + 5 + q * 9, 108, 9, 294);
          }
        }
        for (let q = 0; q < (n * 17) % 23; q++) {
          c.fillStyle = "#b9bfbf";
          c.fillRect(a, 99 + q * 7, 135, 6);
        }
        gloss.fillStyle = "#002ada";
        gloss.fillRect(x + a, y + 100, 135, 308);
        c.fillStyle = "#f8f2e8";
        c.fillRect(a, 185, 135, 10);
      }
      c.fillStyle = "#5e534955";
      c.fillRect(75, 425, 373, 26);
      c.fillStyle = "#fff";
      c.fillRect(69, 414, 374, 14);
      c.restore();
    }
  const diffuse = new T.CanvasTexture(c.canvas),
    metal = new T.CanvasTexture(gloss.canvas);
  diffuse.colorSpace = T.SRGBColorSpace;
  for (const map of [diffuse, metal]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(0.25, 0.25);
    map.anisotropy = 4;
  }
  return new T.MeshStandardMaterial({
    map: diffuse,
    metalnessMap: metal,
    metalness: 0.8,
    roughnessMap: metal,
    roughness: 1,
    normalMap: wall.normalMap,
    normalScale: new T.Vector2(0.19, 0.19),
    vertexColors: true,
    side: T.DoubleSide,
  });
}
