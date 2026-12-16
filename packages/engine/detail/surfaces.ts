import * as T from "three/webgpu";
import {
  transformNormalToView,
  mix,
  normalMap,
  positionLocal,
  texture,
  uv,
  screenUV,
  positionWorld,
  vec2,
  vec3,
  smoothstep,
  time,
} from "three/tsl";
import { streets, weathering } from "./street";
import type { Reflection } from "./reflections";
import { canvas, type Land } from "../geo";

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

export function terrain(
  land: Land,
  bounds: number[],
  road: Surface,
  grass: Surface,
  paving: Surface,
  reflection: Reflection,
  level: number,
  exclude?: (x: number, z: number) => boolean,
) {
  const mat = new T.MeshStandardNodeMaterial();
  const { layer, mask, update, blades } = streets(land, bounds, exclude);
  const detail = weathering();
  const xz = positionLocal.xz.mul(vec2(1, -1));
  const damage = texture(detail, xz.div(10.73));
  const variation = texture(detail, xz.div(38.1)).r;
  const wet = smoothstep(
    0.51,
    0.612,
    damage.r
      .mul(0.68)
      .add(variation.mul(0.17))
      .add(texture(detail, xz.div(2.42)).r.mul(0.15))
      .add(damage.b.mul(0.053)),
  );
  const asphalt = smoothstep(0.32, 0.54, mask.r);
  const stone = smoothstep(0.25, 0.55, mask.g);
  const paint = smoothstep(0.51, 0.89, mask.r.mul(mask.g));
  mat.maskNode = mask.b.lessThan(0.52);
  const water = new T.MeshStandardNodeMaterial();
  const [west, north, east, south] = bounds;
  const plane = new T.PlaneGeometry(east - west, south - north);
  plane.rotateX(-Math.PI / 2);
  plane.translate((east + west) * 0.5, level, (north + south) * 0.5);
  const river = new T.Mesh(plane, water);
  water.maskNode = mask.b.greaterThan(0.16);
  water.color.set(0x0d525e);
  water.roughness = 0.38;
  water.metalness = 0.22;
  const street = xz.div(3.55),
    block = xz.div(2.4),
    lawn = xz.div(2.75);
  const ortho = new T.Texture(land.image);
  ortho.colorSpace = T.SRGBColorSpace;
  ortho.needsUpdate = true;
  const base = texture(ortho, uv()).rgb;
  const soil = texture(grass.map, lawn)
    .rgb.mul(vec3(0.48, 1.04, 0.52))
    .mul(base.add(0.41))
    .mul(variation.add(0.57));
  const sidewalk = texture(paving.map, block).rgb.mul(mask.g.mul(1.13));
  const wear = damage.g
    .mul(0.83)
    .add(0.17)
    .mul(mask.r)
    .mul(variation.add(0.54));
  const tar = texture(road.map, street)
    .rgb.mul(vec3(0.39, 0.425, 0.48))
    .mul(wear);
  const color = mix(mix(soil, sidewalk, stone), tar, asphalt);
  const stripe = mix(
    color,
    vec3(0.69, 0.66, 0.54),
    paint.mul(damage.g).mul(damage.b.mul(0.65).add(0.33)),
  );
  const wetness = wet.mul(asphalt.max(stone)).mul(mask.r.max(mask.g));
  mat.colorNode = stripe.mul(wetness.mul(-0.53).add(1));
  const ground = mix(
    texture(grass.normalMap, lawn).rgb,
    texture(paving.normalMap, block).rgb,
    stone,
  );
  const normals = mix(ground, texture(road.normalMap, street).rgb, asphalt);
  const waveA = texture(
    road.normalMap,
    xz.mul(vec2(0.048, 0.23)).add(time.mul(0.021)),
  ).rg;
  const waveB = texture(
    detail,
    xz.mul(vec2(0.026, 0.13)).sub(time.mul(0.017)),
  ).rr;
  const wave = waveA
    .sub(0.5)
    .mul(vec2(0.21, 0.41))
    .add(waveB.sub(0.5).mul(vec2(0.04, 0.17)));
  const riverNormal = transformNormalToView(
    vec3(wave.x, 1, wave.y).normalize(),
  );
  const damp = wetness.mul(-0.64).add(1);
  mat.normalNode = normalMap(normals, vec2(1.19, 1.19).mul(damp));
  water.normalNode = riverNormal;
  const rough = mix(0.92, 0.74, stone);
  const dry = mix(
    rough,
    texture(road.roughnessMap, street).g.mul(0.89),
    asphalt,
  );
  mat.roughnessNode = mix(dry.clamp(0.56, 1), 0.27, wetness);
  water.emissiveNode = reflection.rendered
    .sample(screenUV.flipY().add(wave.mul(vec2(0.26, 0.65))))
    .rgb.mul(0.43)
    .mul(reflection.enabled);
  const shift = normals.rg.sub(0.5).mul(vec2(0.06, 0.14));
  const bounce = reflection.rendered.sample(screenUV.flipY().add(shift));
  const distance = positionWorld.xz.length();
  const strength = wetness
    .mul(0.285)
    .mul(smoothstep(16, 54, distance).oneMinus());
  mat.emissiveNode = bounce.rgb.mul(strength).mul(reflection.enabled);
  const forecourt = new T.MeshStandardNodeMaterial();
  const tile = positionLocal.xz.div(2.1);
  const patterns = texture(detail, positionLocal.xz.div(8.7));
  const grit = texture(paving.normalMap, tile).rgb;
  const slick = smoothstep(0.49, 0.59, patterns.r.add(patterns.b.mul(0.075)));
  const reflected = reflection.rendered.sample(
    screenUV.flipY().add(grit.rg.sub(0.5).mul(vec2(0.051, 0.12))),
  );
  forecourt.colorNode = texture(paving.map, tile)
    .rgb.mul(vec3(0.83, 0.88, 1.1))
    .mul(slick.mul(-0.48).add(1))
    .mul(patterns.g.mul(0.48).add(0.52));
  forecourt.normalNode = normalMap(
    grit,
    vec2(1.3, 1.3).mul(slick.mul(-0.66).add(1)),
  );
  forecourt.roughnessNode = mix(
    texture(paving.roughnessMap, tile).g,
    0.24,
    slick,
  );
  forecourt.emissiveNode = reflected.rgb
    .mul(slick.mul(0.29).add(0.028))
    .mul(reflection.enabled);
  reflection.receivers.push(mat, forecourt, water);
  return { mat, layer, ortho, update, forecourt, river, blades };
}

export function facade(wall: Surface, sky: T.Texture) {
  const w = 2048,
    c = canvas(w, w),
    gloss = canvas(w, w),
    rooms = canvas(w, w);
  c.drawImage(wall.map.image as HTMLImageElement, 0, 0, w, w);
  c.fillStyle = "#fffcf49a";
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
      const stain = c.createLinearGradient(0, 421, 0, 507);
      stain.addColorStop(0, "#47342a3d");
      stain.addColorStop(1, "#47342a00");
      c.fillStyle = stain;
      for (let k = 0; k < 23; k++) {
        const drip = ((n * 43 + k * 79) % 343) + 81;
        c.fillRect(drip, 423, 2 + (k % 4), 8 + ((31 * k + n * 2) % 77));
      }
      const inset = c.createLinearGradient(93, 67, 410, 421);
      inset.addColorStop(0, "#a79884");
      inset.addColorStop(0.21, "#fff9e9");
      inset.addColorStop(0.78, "#ead9c5");
      inset.addColorStop(1, "#927964");
      c.fillStyle = inset;
      c.fillRect(76, 54, 360, 382);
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
        if ([1, 4, 9, 14].includes(n)) {
          const light = rooms.createLinearGradient(0, y + 121, 0, y + 385);
          light.addColorStop(0, n === 4 ? "#bacdda" : "#ffcb86");
          light.addColorStop(0.6, n === 4 ? "#557085" : "#9d5733");
          light.addColorStop(1, "#37182a");
          rooms.fillStyle = light;
          rooms.fillRect(x + a + 5, y + 106, 126, 293);
          rooms.fillStyle = "#312637";
          rooms.fillRect(x + a + 3, y + 185, 129, 10);
          rooms.fillRect(x + a + 4 + i * 67, y + 313, 50, 87);
          for (let k = 0; k < (n * 17) % 23; k++) {
            rooms.fillStyle = "#241618ad";
            rooms.fillRect(x + a + 4, y + 99 + k * 7, 127, 5);
          }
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
      if (n === 6 || n === 11) {
        c.fillStyle = "#504c54";
        c.fillRect(50, 325, 415, 12);
        for (let i = 0; i < 18; i++) c.fillRect(56 + i * 23, 336, 5, 85);
      }
      c.restore();
    }
  const diffuse = new T.CanvasTexture(c.canvas),
    metal = new T.CanvasTexture(gloss.canvas),
    glow = new T.CanvasTexture(rooms.canvas);
  glow.colorSpace = T.SRGBColorSpace;
  diffuse.colorSpace = T.SRGBColorSpace;
  for (const map of [diffuse, metal, glow]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(0.25, 0.25);
    map.anisotropy = 4;
  }
  return new T.MeshStandardMaterial({
    map: diffuse,
    emissiveMap: glow,
    emissive: 0xffe7d8,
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
