import * as T from "three/webgpu";
import {
  mix,
  uniform,
  texture,
  vec3,
  positionWorldDirection,
  smoothstep,
  uv,
} from "three/tsl";
import type { sunset } from "../view";

// Keep cloud structure from the panorama, but light the sky in linear space.
export function dusk(skyline: ReturnType<typeof sunset>, pano: T.Texture) {
  const material = new T.MeshBasicNodeMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sun = uniform(new T.Vector3(-0.9, 0.127, 0.41).normalize());
  const daylight = uniform(1),
    warm = uniform(1);
  const dir = positionWorldDirection.normalize();
  const up = dir.y.max(0);
  const source = texture(pano, uv()).rgb;
  const luminance = source.dot(vec3(0.24, 0.65, 0.11));
  const cloud = source.mul(0.63).add(luminance.mul(0.48));
  const azure = vec3(0.039, 0.145, 0.38);
  const rose = vec3(0.98, 0.157, 0.106);
  const twilight = mix(vec3(1, 0.49, 0.135), rose, smoothstep(0.02, 0.17, up));
  const sky = mix(
    twilight,
    vec3(0.16, 0.087, 0.33),
    smoothstep(0.115, 0.36, up),
  );
  const grade = mix(sky, azure, smoothstep(0.29, 0.64, up));
  const mist = mix(grade, vec3(0.065, 0.19, 0.47), warm.oneMinus());
  const delta = dir.sub(sun).length();
  const disk = smoothstep(0.022, 0.024, delta).oneMinus();
  const halo = delta
    .mul(-7.3)
    .exp()
    .mul(1.42)
    .add(delta.mul(-27).exp().mul(2.4));
  const rays = vec3(1, 0.373, 0.068)
    .mul(halo)
    .add(vec3(3.2, 2.4, 1.3).mul(disk));
  const painted = mist
    .mul(cloud.mul(2.28).add(0.19))
    .add(source.mul(vec3(0.21, 0.08, 0.23)));
  const night = cloud
    .mul(vec3(0.036, 0.054, 0.17))
    .add(vec3(0.004, 0.006, 0.022));
  material.colorNode = mix(night, painted.add(rays), daylight);
  skyline.dome.material.map?.dispose();
  skyline.dome.material.dispose();
  (skyline.dome as T.Mesh).material = material;
  skyline.dome.rotation.set(0.039, 2.53, 0.056, "YXZ");
  skyline.sun.removeFromParent();
  return (light: number, angle: number) => {
    daylight.value = light;
    warm.value = 1 - T.MathUtils.smoothstep(angle, 0.19, 0.73);
    sun.value.set(-0.92, angle, 0.4).normalize();
  };
}

// A soft, depth-tested corona around visible bulbs.
export function haloMaterial(color: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of [
    [0, 1],
    [0.08, 0.72],
    [0.17, 0.37],
    [0.38, 0.13],
    [0.74, 0.036],
    [1, 0],
  ])
    g.addColorStop(t, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.SpriteMaterial({
    color,
    map: new T.CanvasTexture(c),
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
}

export function lights(root: T.Object3D, car: T.Group, points: T.Vector3[]) {
  const lamps = haloMaterial(0xffcd86),
    red = haloMaterial(0xff1606);
  for (const s of [-1, 1]) {
    const bulb = new T.Sprite(red);
    bulb.position.set(0.66 * s, 0.788, 2.246);
    bulb.scale.set(1.02, 0.37, 1);
    car.add(bulb);
  }
  const nearest = Array.from({ length: 18 }, () => {
    const bulb = new T.Sprite(lamps);
    bulb.scale.set(6, 4.2, 1);
    root.add(bulb);
    return bulb;
  });
  const focus = new T.Vector3(Infinity, 0, Infinity);
  return (daylight: number, angle: number) => {
    lamps.opacity =
      (1 - T.MathUtils.smoothstep(angle, 0.23, 0.54)) *
      (1.15 - daylight * 0.32);
    red.opacity = 0.95 - daylight * 0.29;
    const x = -root.position.x,
      z = -root.position.z;
    if (Math.hypot(focus.x - x, focus.z - z) < 30) return;
    focus.set(x, 0, z);
    const local = points.filter((p) => p.distanceToSquared(focus) < 220 * 220);
    local.sort(
      (a, b) => a.distanceToSquared(focus) - b.distanceToSquared(focus),
    );
    nearest.forEach((s, i) => {
      s.visible = !!local[i];
      if (s.visible) s.position.copy(local[i]);
    });
  };
}
