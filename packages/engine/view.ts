import * as T from "three/webgpu";
export async function view() {
  const renderer = new T.WebGPURenderer({ antialias: true });
  await renderer.init();
  document.body.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.08, 2500);
  scene.background = new T.Color(0xffac8a);
  scene.fog = new T.FogExp2(0xffc399, 0.003);
  const sun = new T.DirectionalLight(0xffdfaa, 2.1),
    sky = new T.HemisphereLight(0xfffaff, 0xd695a6, 1.7);
  sun.position.set(-80, 55, 35);
  scene.add(sun, sky);
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  window.onresize = resize;
  resize();
  return { renderer, scene, camera, sun, sky };
}
export function sunset(scene: T.Scene) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d")!,
    sky = g.createLinearGradient(0, 0, 0, 570);
  for (const [h, color] of [
    [0, "#1d376b"],
    [0.47, "#497cb0"],
    [0.68, "#b67fad"],
    [0.79, "#ee9092"],
    [0.89, "#ffcb94"],
    [1, "#ffdfa6"],
  ] as const)
    sky.addColorStop(h, color);
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 125; i++) {
    g.fillStyle = i % 3 ? "#ffcfa532" : "#fff0c72c";
    const u = (i * 371.5) % 2048,
      v = 254 + Math.sin(i * 42) * 90 + (i % 11) * 10;
    g.beginPath();
    g.ellipse(u, v, 10 + (i % 17) * 6, 1 + (i % 8), 0, 0, 7);
    g.fill();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const dome = new T.Mesh(
    new T.SphereGeometry(1600, 48, 32),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map,
      fog: false,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -10;
  scene.add(dome);
  const sun = new T.Mesh(
    new T.CircleGeometry(37, 56),
    new T.MeshBasicMaterial({ color: 0xfff6ca, fog: false, depthWrite: false }),
  );
  sun.position.set(-916, 136, 380);
  sun.lookAt(0, 0, 0);
  sun.renderOrder = -9;
  scene.add(sun);
  return { dome, sun };
}
