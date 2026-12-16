import * as T from "three/webgpu";
import { screenUV, texture, uniform } from "three/tsl";

// A low-resolution second view mirrors the camera across the road underfoot.
// Omit both receiving materials from that pass to avoid a texture feedback loop.
export function reflections(
  renderer: T.WebGPURenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
) {
  const target = new T.RenderTarget(512, 288, { depthBuffer: true });
  const mirror = new T.PerspectiveCamera();
  const direction = new T.Vector3();
  const enabled = uniform(0);
  const rendered = texture(target.texture, screenUV.flipY());
  const receivers: T.Material[] = [];
  let last = -Infinity,
    slow = 0,
    skipUntil = 0;
  function update(y: number) {
    const now = performance.now();
    if (now - last > 70) slow++;
    else slow = Math.max(0, slow - 1);
    last = now;
    if (slow >= 5) {
      skipUntil = now + 4000;
      slow = 0;
    }
    if (now < skipUntil || camera.position.y <= y + 0.02) {
      enabled.value = 0;
      return;
    }
    mirror.copy(camera);
    mirror.position.y = 2 * y - camera.position.y;
    camera.getWorldDirection(direction);
    direction.y = -direction.y;
    mirror.lookAt(direction.add(mirror.position));
    const old = renderer.getRenderTarget(),
      shadows = sun.shadow.autoUpdate;
    try {
      sun.shadow.autoUpdate = false;
      for (const m of receivers) m.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
      enabled.value = 1;
    } finally {
      renderer.setRenderTarget(old);
      sun.shadow.autoUpdate = shadows;
      for (const m of receivers) m.visible = true;
    }
  }
  return { rendered, enabled, receivers, update };
}
export type Reflection = ReturnType<typeof reflections>;
