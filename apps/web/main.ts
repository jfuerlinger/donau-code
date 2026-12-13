import * as T from "three/webgpu";
import { view } from "../../packages/engine/view";
import { landscape } from "../../packages/engine/geo";
import { stream } from "../../packages/engine/tiles";
import cfg from "../../cities/linz/manifest.json";
const { scene, camera, renderer } = await view();
const land = await landscape(cfg),
  root = new T.Group();
scene.add(root);
root.add(land.ground);
const tiles = stream(root, land, cfg.id);
let [x, z] = cfg.spawn,
  yaw = -2.05;
tiles.update(x, z);
await Promise.all([...tiles.pending.values()].slice(0, 4));
const keys = new Set<string>();
onkeydown = (e) => keys.add(e.code);
onkeyup = (e) => keys.delete(e.code);
onmousemove = (e) => {
  if (e.buttons) yaw += e.movementX * 0.004;
};
let time = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(),
    dt = Math.min(0.08, (now - time) / 1000);
  time = now;
  const axis = (a: string, b: string) =>
    Number(keys.has(a)) - Number(keys.has(b));
  yaw += axis("KeyD", "KeyA") * dt * 2;
  const speed = axis("KeyW", "KeyS") * dt * 8;
  x += Math.sin(yaw) * speed;
  z -= Math.cos(yaw) * speed;
  tiles.update(x, z);
  root.position.set(-x, 0, -z);
  camera.position.set(0, land.height(x, z) + 1.8, 0);
  camera.lookAt(Math.sin(yaw), camera.position.y, -Math.cos(yaw));
  renderer.render(scene, camera);
  document.body.dataset.ready = "true";
});
