import * as T from "three/webgpu";
import { view } from "../../packages/engine/view";
const { scene, camera, renderer } = await view();
scene.add(new T.GridHelper(500, 250, 0xff5588, 0x353351));
camera.position.set(0, 2, 5);
onkeydown = (e) => camera.translateZ(e.code === "KeyW" ? -1 : 1);
renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
  document.body.dataset.ready = "true";
});
