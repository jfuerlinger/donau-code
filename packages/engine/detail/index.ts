import { streetscape } from "./streetscape";
import type { activity } from "../ambient";
import { coupe, dress, streetLife } from "./models";
import { embankment } from "./bank";
import { dusk, lights } from "./light";
import { reflections } from "./reflections";
import { canopy } from "./trees";
import type { human, trees } from "../models";
import * as T from "three/webgpu";
import type { Land } from "../geo";
import type { sunset, view } from "../view";
import type { stream } from "../tiles";
import { surface, picture, terrain, facade } from "./surfaces";
import { refineBuildings, finishes } from "./architecture";

type Stage = Awaited<ReturnType<typeof view>> & {
  crowd: ReturnType<typeof activity>;
  grove: ReturnType<typeof trees>;
  land: Land;
  bounds: number[];
  skyline: ReturnType<typeof sunset>;
  tiles: ReturnType<typeof stream>;
  buildings: T.Group[];
  bulbs: T.Vector3[];
  exclude?: (x: number, z: number) => boolean;
  car: T.Group;
  player: ReturnType<typeof human>;
};
const tick = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
export async function upgrade({
  scene,
  camera,
  sky,
  sun,
  renderer,
  skyline,
  land,
  grove,
  bounds,
  tiles,
  buildings,
  bulbs,
  exclude,
  car,
  player,
  crowd,
}: Stage) {
  const [pano, env, road, paving, grass] = await Promise.all([
    picture("sunset.webp"),
    picture("reflection.webp"),
    surface("road"),
    surface("paving"),
    surface("grass"),
  ]);
  const level =
    Math.min(...land.data.heights.map((row) => Math.min(...row))) + 0.09;
  const mirror = reflections(renderer, scene, camera, sun);
  const {
    mat: ground,
    update,
    forecourt,
    river,
    blades,
    layer,
    ortho,
  } = terrain(land, bounds, road, grass, paving, mirror, level, exclude);
  const [wall, metal, brick, fabric, branch, alpha] = await Promise.all([
    surface("wall"),
    surface("metal"),
    surface("brick"),
    surface("fabric"),
    picture("leaves.jpg"),
    picture("alpha.jpg", false),
  ]);
  const reduced = renderer.getPixelRatio() < 1;
  const city = facade(wall, env);
  const materials = finishes(wall, metal, brick, forecourt, grass);
  for (const set of [road, paving, grass, wall, brick, fabric]) {
    if (!reduced) await tick();
    for (const tex of Object.values(set)) renderer.initTexture(tex);
  }
  if (!reduced) await tick();
  renderer.initTexture(layer);
  if (!reduced) await tick();
  renderer.initTexture(ortho);
  renderer.initTexture(pano);
  if (!reduced) await tick();
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentRotation.y = 2.53;
  const skyLight = dusk(skyline, pano);
  sky.color.set(0xa6c8ff);
  sky.groundColor.set(0x9b769d);
  sun.color.set(0xffbf76);
  renderer.domElement.style.filter = "contrast(1.09) saturate(1.12)";
  scene.environmentIntensity = 0.72;
  renderer.shadowMap.enabled = !reduced;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = !reduced;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -29,
    right: 29,
    bottom: -29,
    top: 29,
    near: 1,
    far: 192,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.032;
  sun.shadow.radius = 2;
  scene.add(sun.target);

  if (!reduced) await tick();
  canopy(grove, branch, alpha);
  if (!reduced) await tick();
  const paint = coupe(car);
  if (!reduced) await tick();
  streetLife(car, paint, crowd.cars, crowd.people);
  if (!reduced) await tick();
  const illuminate = lights(land.ground.parent!, car, bulbs);
  dress(player, fabric);
  if (!reduced) await tick();
  refineBuildings(buildings, materials.map, materials.paint);
  if (!reduced) await tick();
  tiles.detail(city);
  const decorate = streetscape(land.ground.parent!, tiles, land);
  if (!reduced) await tick();
  // Let the GPU prepare the ground and river shaders before showing them.
  const probe = new T.Mesh(land.ground.geometry, ground);
  probe.receiveShadow = true;
  probe.frustumCulled = false;
  await renderer.compileAsync(probe, camera, scene);
  await renderer.compileAsync(river, camera, scene);
  if (!reduced) await tick();
  land.ground.material.map?.dispose();
  land.ground.material.dispose();
  (land.ground as T.Mesh).material = ground;
  land.ground.receiveShadow = true;
  land.ground.parent!.add(river, blades, embankment(land, bounds, level, wall));

  const eveningFog = new T.Color(0xfaa087);
  return (floor: number, daylight: number, hour: number) => {
    const elevation =
      0.165 + Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12)) * 0.95;
    skyLight(daylight, elevation);
    illuminate(daylight, elevation);
    const interior = 0.92 - T.MathUtils.smoothstep(elevation, 0.16, 0.68) * 0.8;
    city.emissiveIntensity = interior;
    materials.glass.emissiveIntensity = interior;
    (scene.fog as T.FogExp2).color.set(0x272450).lerp(eveningFog, daylight);
    scene.environmentIntensity = 0.16 + daylight * 1.07;
    (scene.fog as T.FogExp2).density *= 0.62;
    sun.position.set(-80, floor + 22 + elevation * 67, 33);
    sun.target.position.set(0, floor, 0);
    sun.intensity = 0.16 + daylight * 3.62;
    const origin = land.ground.parent!.position;
    update(-origin.x, -origin.z);
    decorate(-origin.x, -origin.z);
    if (!reduced) mirror.update(floor - 0.045);
  };
}
