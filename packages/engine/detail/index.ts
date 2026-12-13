import type { activity } from "../ambient";
import { coupe, dress, streetLife } from "./models";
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
  car: T.Group;
  player: ReturnType<typeof human>;
};
const tick = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
export async function upgrade({
  scene,
  camera,
  sun,
  renderer,
  skyline,
  land,
  grove,
  bounds,
  tiles,
  buildings,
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
  const {
    mat: ground,
    layer,
    ortho,
  } = terrain(land, bounds, road, grass, paving);
  const [wall, metal, brick, fabric, branch, alpha] = await Promise.all([
    surface("wall"),
    surface("metal"),
    surface("brick"),
    surface("fabric"),
    picture("leaves.jpg"),
    picture("alpha.jpg", false),
  ]);
  const city = facade(wall, env);
  const materials = finishes(wall, metal, brick, paving, grass);
  for (const set of [road, paving, grass, wall, brick, fabric]) {
    await tick();
    for (const tex of Object.values(set)) renderer.initTexture(tex);
  }
  await tick();
  renderer.initTexture(layer);
  await tick();
  renderer.initTexture(ortho);
  renderer.initTexture(pano);
  await tick();
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentRotation.y = 2.53;
  skyline.dome.material.map?.dispose();
  skyline.dome.material.map = pano;
  skyline.dome.material.needsUpdate = true;
  skyline.dome.rotation.set(0.039, 2.53, 0.056, "YXZ");
  skyline.sun.removeFromParent();
  scene.environmentIntensity = 0.72;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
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

  await tick();
  canopy(grove, branch, alpha);
  await tick();
  const paint = coupe(car);
  await tick();
  streetLife(car, paint, crowd.cars, crowd.people);
  await tick();
  dress(player, fabric);
  await tick();
  refineBuildings(buildings, materials.map, materials.paint);
  await tick();
  tiles.detail(city);
  await tick();
  const probe = new T.Mesh(land.ground.geometry, ground);
  probe.receiveShadow = true;
  probe.frustumCulled = false;
  await renderer.compileAsync(probe, camera, scene);
  await tick();
  land.ground.material.map?.dispose();
  land.ground.material.dispose();
  (land.ground as T.Mesh).material = ground;
  land.ground.receiveShadow = true;

  return (floor: number, daylight: number) => {
    scene.environmentIntensity = 0.08 + daylight * 0.96;
    (scene.fog as T.FogExp2).density *= 0.73;
    sun.position.set(-80, floor + 36, 23);
    sun.target.position.set(0, floor, 0);
    sun.intensity = 0.09 + daylight * 3.15;
  };
}
