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
