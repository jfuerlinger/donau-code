import * as T from "three/webgpu";
import { view, sunset } from "../../packages/engine/view";
import { landscape, type Pt } from "../../packages/engine/geo";
import { stream } from "../../packages/engine/tiles";
import { physics } from "../../packages/engine/physics";
import { human, vehicle, trees, shadow } from "../../packages/engine/models";
import type City from "../../cities/linz/manifest.json";
const cities = import.meta.glob<typeof City>("../../cities/*/manifest.json", {
  import: "default",
});
const scripts = import.meta.glob("../../cities/*/*.json", {
  import: "default",
});
const params = new URLSearchParams(location.search);
const path =
  "../../cities/" + (params.get("city") ?? "linz") + "/manifest.json";
const cfg = await (cities[path] ?? cities["../../cities/linz/manifest.json"])();
const data = await scripts["../../cities/" + cfg.id + "/" + cfg.quests]();

import { heroes } from "../../cities/linz/heroes";
import { Story } from "../../packages/gameplay/quests";

import { activity } from "../../packages/engine/ambient";
import { bridges } from "../../cities/linz/bridges";
import { synth } from "../../packages/gameplay/audio";
import { atlas } from "./map";
import { hud, ui, set, get, key, btn } from "./hud";
const story = new Story(data),
  display = hud(story);
const sound = synth();
get("hud").insertAdjacentHTML(
  "beforeend",
  '<div id="speed"></div><div id="hints"></div><div id="note"></div>',
);
document.body.append(get("toast"));
set("note", ui.start);
const start = performance.now();
const [{ scene, camera, renderer, sun, sky }, land, phys] = await Promise.all([
  view(),
  landscape(cfg),
  physics(),
]);
document.body.dataset.api =
  "isWebGPUBackend" in renderer.backend ? "WebGPU" : "WebGL2";
const root = new T.Group(),
  skyline = sunset(scene);
scene.add(root);
root.add(land.ground);
const grove = trees(root, land);
const extra: Pt[][] = [];
const hero =
  cfg.id === "linz" && cfg.heroes.length ? heroes(root, land, extra) : null;
const fixtures = hero ? bridges(root, land) : null;
const map = atlas(land, cfg, story),
  crowd = activity(root, land, hero?.clearRoute);
const tiles = stream(root, land, cfg.id, renderer, hero?.skip);
let [x, z] = cfg.spawn,
  yaw = -1.98,
  pitch = 0.21,
  orbit = 0,
  speed = 0,
  gravity = 0,
  jump = 0,
  ride = 0,
  stress = 0;
const check = new URLSearchParams(location.search).get("view");
if (hero && check === "platz") {
  [x, z] = cfg.pois["Hauptplatz"];
  yaw = 1.54;
  pitch = -0.22;
}
if (hero && check === "stand") {
  [x, z] = hero.stadium.world(-20, -36);
  yaw = -2.53;
}
if (hero && check === "entry") {
  [x, z] = hero.stadium.world(-20, -72);
  yaw = -2.53;
}
if (hero && check === "office") {
  [x, z] = hero.office.world(-20, 0);
  yaw = 0.68;
}
if (hero && check === "home") {
  [x, z] = hero.office.world(-56, 0);
  yaw = 0.681;
  pitch = 0.03;
}
const alex = human(root),
  shade = shadow(root, 1.58);
const parking = cfg.parking;
const fleet = parking.map(([a, b], i) => {
  const m = vehicle(root, i + 1);
  m.position.set(a, land.height(a, b), b);
  m.rotation.y = -yaw;
  return m;
});
const slot = "donau-1-" + cfg.id;
let hour = 18.4,
  autosave = 0;
function save() {
  try {
    localStorage.setItem(
      slot,
      JSON.stringify({
        x,
        z,
        ride,
        yaw,
        hour,
        stress,
        story: story.state,
        parking: fleet.map((m) => [m.position.x, m.position.z, m.rotation.y]),
      }),
    );
    return true;
  } catch {
    return false;
  }
}
try {
  const saved = JSON.parse(localStorage.getItem(slot) ?? "null");
  if (
    !check &&
    saved &&
    Number.isFinite(saved.x) &&
    Number.isFinite(saved.z) &&
    saved.story &&
    Array.isArray(saved.story.done) &&
    saved.parking?.length === fleet.length
  ) {
    x = saved.x;
    z = saved.z;
    yaw = saved.yaw;
    ride = saved.ride;
    stress = saved.stress;
    hour = saved.hour;
    story.state = saved.story;
    fleet.forEach((v, i) => {
      const [a, b, r] = saved.parking[i];
      v.position.set(a, land.height(a, b), b);
      v.rotation.y = r;
    });
  }
} catch {}
if (!check) onpagehide = () => save();
const shadows = fleet.map((_, i) => shadow(root, i === 0 ? 4.7 : 1.8));
tiles.update(x, z);
await Promise.all([...tiles.pending.values()].slice(0, 4));
let menu = "",
  impact = false;
const runner = human(root, 0xff7846, false);
const beacon = new T.Mesh(
  new T.OctahedronGeometry(0.66),
  new T.MeshBasicMaterial({ color: 0x42ffcb }),
);
root.add(beacon);
function closeMenu() {
  display.overlay.hidden = true;
  menu = "";
  story.dialog = false;
}
function stop() {
  keys.clear();
  document.exitPointerLock?.();
}
const keys = new Set<string>();
function nearby() {
  let best = 4,
    index = -1;
  fleet.forEach((m, i) => {
    const d = Math.hypot(m.position.x - x, m.position.z - z);
    if (d < best) {
      best = d;
      index = i;
    }
  });
  return index;
}
function pause() {
  stop();
  menu = "pause";
  display.overlay.hidden = false;
  set(
    "overlay",
    '<section><div class="eyebrow">' +
      cfg.name +
      " · " +
      ui.title +
      "</div><h2>" +
      ui.pause +
      "</h2><p>" +
      ui.label +
      "</p><p>" +
      key("WASD") +
      ui.move +
      "　" +
      key("Shift") +
      ui.run +
      "　" +
      key("␣") +
      ui.jump +
      "</p><p>" +
      key("E") +
      ui.drive +
      "　" +
      key("F") +
      ui.step +
      "　" +
      key("J") +
      ui.log +
      "</p><p>" +
      ui.gamepad +
      "</p>" +
      btn("close", ui.continue) +
      btn("KeyM", key("M") + ui.map) +
      btn("save", ui.save) +
      btn("reset", ui.return) +
      btn("KeyV", key("V") + ui.music) +
      btn("KeyB", key("B") + ui.debug) +
      btn("credits", ui.credits) +
      "</section>",
  );
}
function action(code: string) {
  sound.start();
  if (!story.dialog && ["KeyM", "KeyB"].includes(code)) {
    if (menu === "map") closeMenu();
    else {
      stop();
      menu = "map";
      map.open(
        x,
        z,
        yaw,
        code === "KeyB",
        [...tiles.loaded.values()].flatMap((t) => t.blocks).concat(extra),
      );
    }
    return;
  }
  if (code === "KeyV") {
    story.note(sound.toggle() ? ui.quiet : ui.sound);
    return;
  }
  if (!story.dialog && (menu || code === "Escape" || code === "KeyP")) {
    if (!menu) {
      pause();
      return;
    }
    if (code === "credits") {
      set(
        "overlay",
        "<section><h2>" +
          ui.credits +
          "</h2><p>" +
          ui.title +
          ' · MIT</p><p>© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> · ODbL</p><p>CC BY 4.0 · <a href="https://3d.linz.at/" target="_blank">3d.linz.at</a> · <a href="https://www.doris.at/" target="_blank">Land OÖ</a> · <a href="https://basemap.at/" target="_blank">basemap.at</a></p><p><a href="https://polyhaven.com/license" target="_blank">Poly Haven</a> · CC0</p><p><a href="https://github.com/jfuerlinger/donau-code/blob/main/DATA_LICENSES.md" target="_blank">' +
          ui.credits +
          "</a></p>" +
          btn("close", ui.back) +
          "</section>",
      );
      return;
    }
    if (code === "delete") map.clear();
    else if (code === "save") {
      if (save()) story.note(ui.saved);
    } else if (code === "reset") {
      [x, z] = cfg.spawn;
      speed = ride = jump = gravity = 0;
      yaw = -1.98;
      fleet.forEach((m, i) => {
        const [a, b] = parking[i];
        m.position.set(a, land.height(a, b), b);
        m.rotation.y = -yaw;
      });
    } else if (code.startsWith("quest")) story.select(Number(code.slice(5)));
    else if (!["Escape", "KeyP", "close", "KeyJ"].includes(code)) return;
    closeMenu();
    return;
  }
  if (story.dialog) {
    if (code === "Escape") {
      closeMenu();
      return;
    }
    if (!/^Digit[1-4]$/.test(code) && code !== "Enter") return;
    const i = code === "Enter" ? 0 : Number(code.slice(-1)) - 1;
    if (story.answer(i)) {
      sound.note(880);
      closeMenu();
      if (!check) save();
    } else if (!story.step.circuit || i === 3) story.note(ui.wrong);
    return;
  }
  if (code === "KeyJ") {
    if (menu) {
      if (code.startsWith("quest")) story.select(Number(code.slice(5)));
      closeMenu();
    } else {
      menu = "log";
      stop();
      display.log();
    }
    return;
  }
  if (code === "KeyF") {
    const result = story.interact(x, z, ride, speed);
    if (result === "ok") stop();
    else story.note(ui[result]);
  }
  if (code === "Space" && !ride && jump === 0) gravity = 6;
  if (code === "KeyE") {
    if (ride) {
      const dx = Math.cos(yaw),
        dz = Math.sin(yaw);
      for (const side of [1, -1]) {
        const a = x + dx * side * 1.46,
          b = z + dz * side * 1.46;
        if (
          phys.behind(x, z, dx * side, dz * side, 2) < 1.76 ||
          land.height(a, b) < -0.5 ||
          a <= cfg.bounds[0] + 3 ||
          a >= cfg.bounds[2] - 3 ||
          b <= cfg.bounds[1] + 3 ||
          b >= cfg.bounds[3] - 3
        )
          continue;
        x = a;
        z = b;
        break;
      }
      ride = 0;
      speed = 0;
    } else {
      const i = nearby();
      if (i >= 0) {
        ride = i + 1;
        x = fleet[i].position.x;
        z = fleet[i].position.z;
        yaw = -fleet[i].rotation.y;
        speed = jump = gravity = 0;
      }
    }
  }
}
display.overlay.onclick = (e) => {
  const el = (e.target as Element).closest("button");
  if (el) action(el.dataset.key!);
  else if (e.target === display.overlay) closeMenu();
};
onkeydown = (e) => {
  if (!e.repeat) action(e.code);
  keys.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => keys.clear();
renderer.domElement.onclick = () => {
  sound.start();
  renderer.domElement.requestPointerLock()?.catch(() => {});
};
onmousemove = (e) => {
  if (!menu && !story.dialog && (document.pointerLockElement || e.buttons)) {
    if (ride) orbit += e.movementX * 0.004;
    else yaw += e.movementX * 0.004;
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.003, -0.23, 0.99);
  }
};
const axis = (a: string, b: string) =>
  Number(keys.has(a)) - Number(keys.has(b));
let previous: boolean[] = [],
  lastMap = 0;
function controls(dt: number) {
  const pad = navigator.getGamepads?.()[0];
  if (!pad) return [0, 0, 0];
  const buttons = pad.buttons.map((b) => b.pressed);
  buttons.forEach((v, i) => {
    if (!v || previous[i]) return;
    if (story.dialog)
      action(["Digit1", "Digit2", "Digit3", "Digit4"][i] ?? "Escape");
    else if (menu && [0, 12, 13].includes(i)) {
      const options = Array.from(display.overlay.querySelectorAll("button"));
      if (!options.length) return;
      const selected = options.findIndex((b) => b === document.activeElement);
      if (i === 0) options[Math.max(0, selected)].click();
      else
        options[
          (selected + (i === 12 ? -1 : 1) + options.length) % options.length
        ].focus();
    } else
      action(
        (
          {
            0: "Space",
            1: "Escape",
            2: "KeyF",
            3: "KeyE",
            8: "KeyM",
            9: "KeyP",
            4: "KeyJ",
          } as Record<number, string>
        )[i] ?? "",
      );
  });
  previous = buttons;
  const stick = (i: number) =>
    Math.abs(pad.axes[i] ?? 0) > 0.16 ? pad.axes[i] : 0;
  if (!menu && !story.dialog) {
    if (ride) orbit += stick(2) * dt * 4;
    else yaw += stick(2) * dt * 3;
    pitch = T.MathUtils.clamp(pitch + stick(3) * dt * 1.6, -0.23, 0.99);
  }
  return [-stick(1), stick(0), Number(buttons[5])];
}
let time = performance.now(),
  frames = 0,
  stamp = time;
let followY = 0;
let slowFrames = 0,
  reduced = false;
let drawDetails:
  ((floor: number, daylight: number, hour: number) => void) | undefined;
async function enhance() {
  try {
    document.body.dataset.detail = "loading";
    const { upgrade } = await import("../../packages/engine/detail");
    drawDetails = await upgrade({
      renderer,
      scene,
      camera,
      sun,
      sky,
      skyline,
      land,
      grove,
      bounds: cfg.bounds,
      tiles,
      buildings: hero
        ? [hero.office.g, hero.stadium.g, ...fixtures!.structure]
        : [],
      bulbs: fixtures?.bulbs ?? [],
      exclude: hero?.paved,
      car: fleet[0],
      player: alex,
      crowd,
    });
  } catch (error) {
    document.body.dataset.detail = "fallback";
    console.warn("Detail", error);
  }
}
renderer.setAnimationLoop(() => {
  const now = performance.now(),
    dt = Math.max(0.001, Math.min(0.066, (now - time) / 1000));
  // Several consecutive multi-hundred-ms frames indicate severe GPU pressure.
  // Ignore first-frame shader compilation and individual streaming stalls.
  if (!drawDetails && !reduced && document.body.dataset.ready) {
    slowFrames = !document.hidden && now - time > 175 ? slowFrames + 1 : 0;
    if (slowFrames >= 3) {
      reduced = true;
      renderer.setPixelRatio(0.5);
    }
  }
  time = now;
  const [gas, turn, run] = controls(dt);
  sound.update(speed, ride, impact, !!menu || story.dialog);
  if (menu || story.dialog) {
    story.timer -= dt;
    display.prompt(x, z, yaw, ride, nearby(), stress);
    return;
  }
  impact = false;
  const forward = T.MathUtils.clamp(
      gas + axis("KeyW", "KeyS") + axis("ArrowUp", "ArrowDown"),
      -1,
      1,
    ),
    steer = T.MathUtils.clamp(
      turn + axis("KeyD", "KeyA") + axis("ArrowRight", "ArrowLeft"),
      -1,
      1,
    );
  const stair = hero?.onStairs(x, z) ?? false;
  const sprint = run || keys.has("ShiftLeft");
  const max =
    stair && !ride ? (sprint ? 3.4 : 1.55) : [sprint ? 8 : 4, 32, 8, 12][ride];
  speed = T.MathUtils.damp(
    speed,
    (keys.has("Space") && ride ? 0 : forward) *
      max *
      (ride && forward < 0 ? 0.35 : 1),
    ride ? 2.45 : 13,
    dt,
  );
  yaw +=
    steer *
    dt *
    (ride ? Math.min(1, Math.abs(speed) / 3) * Math.sign(speed) * 1.6 : 2.6);
  orbit = T.MathUtils.damp(orbit, 0, ride ? 2 : 12, dt);
  phys.sync(x, z, tiles.loaded, extra);
  const pos = phys.move(
    x,
    z,
    Math.sin(yaw) * speed,
    -Math.cos(yaw) * speed,
    dt,
    ride === 1,
  );
  const [l, t, r, b] = cfg.bounds;
  const blocked =
    (ride !== 0 && !stair && hero?.onStairs(pos.x, pos.z)) ||
    land.height(pos.x, pos.z) < -0.5 ||
    pos.x < l + 3 ||
    pos.z < t + 3 ||
    pos.x > r - 3 ||
    pos.z > b - 3;
  if (
    blocked ||
    Math.hypot(pos.x - x, pos.z - z) < Math.abs(speed) * dt * 0.48
  ) {
    if (Math.abs(speed) > 4) {
      stress += 5;
      impact = true;
    }
    speed = 0;
  }
  if (!blocked) {
    x = pos.x;
    z = pos.z;
  }
  tiles.update(x, z);
  gravity -= 16 * dt;
  jump = Math.max(0, jump + gravity * dt);
  if (!jump) gravity = 0;
  const floor = land.height(x, z),
    y = floor + jump;
  if (ride) {
    const car = fleet[ride - 1];
    car.position.set(x, floor, z);
    car.rotation.y = -yaw;
  }
  alex.body.visible = ride !== 1;
  alex.body.position.set(x, y + (ride === 2 ? 0.18 : 0), z);
  alex.body.rotation.y = -yaw;
  alex.animate(dt, speed, ride, !!jump, stair);
  shade.position.set(x, floor + 0.055, z);
  shade.scale.set(ride === 1 ? 2.6 : 1, ride === 1 ? 3.5 : 1, 1);
  root.position.set(-x, 0, -z);
  const u = -Math.sin(yaw + orbit),
    v = Math.cos(yaw + orbit);
  let n = phys.behind(x, z, u, v, ride === 1 ? 7.4 : 4.15);
  const [su, sv] = hero?.stadium.local(x, z) ?? [Infinity, Infinity];
  // The concrete plinth hides all seat shells from street level.
  if (hero)
    for (const rows of hero.seatRows)
      rows.visible = Math.abs(su) < 68 && Math.abs(sv) < 56 && y > 11;
  if (Math.abs(su) < 58 && Math.abs(sv) < 40 && floor > 15.5)
    n = Math.min(n, 2.4);
  followY =
    stair && Math.abs(y - followY) < 1
      ? T.MathUtils.damp(followY, y, 17, dt)
      : y;
  camera.position.set(
    u * n,
    Math.max(
      land.height(x + u * n, z + v * n) + 0.55,
      followY + 1.23 + n * Math.tan(pitch) + (ride === 1 ? 0.7 : 0),
    ),
    v * n,
  );
  for (let f = 0.2; f <= 1; f += 0.2)
    camera.position.y = Math.max(
      camera.position.y,
      y + 1 + (land.height(x + u * n * f, z + v * n * f) + 0.57 - y - 1) / f,
    );
  if (Math.abs(su) < 58 && Math.abs(sv) < 40 && floor > 15.5)
    camera.position.y = Math.max(camera.position.y, y + 2.55);
  camera.lookAt(0, followY + (stair ? 1.52 : 1.18), 0);
  if (crowd.update(x, z, dt, stress, speed)) {
    impact = true;
    stress += 12;
    speed *= 0.48;
  }
  stress = T.MathUtils.clamp(stress - dt * 0.42, 0, 100);
  hour = (hour + dt * 0.026) % 24;
  const daylight = T.MathUtils.smoothstep(
    Math.sin(((hour - 6) * Math.PI) / 12),
    -0.58,
    0.27,
  );
  sky.intensity = 0.49 + 1.12 * daylight;
  sun.intensity = 0.19 + 1.86 * daylight;
  skyline.dome.material.color.setRGB(
    0.055 + 0.945 * daylight,
    0.076 + 0.924 * daylight,
    0.19 + 0.81 * daylight,
  );
  skyline.sun.visible = daylight > 0.37;
  skyline.sun.position.y = 137 + Math.cos(((hour - 12) * Math.PI) / 12) * 351;
  const fog = scene.fog as T.FogExp2;
  fog.density =
    0.0023 + 0.0027 * Math.max(0, Math.cos(((hour - 7) * Math.PI) / 6)) ** 5;
  fog.color.set(0x282242).lerp(new T.Color(0xffc399), daylight);
  shadows.forEach((m, i) => {
    const p = fleet[i].position;
    m.position.set(p.x, p.y + 0.065, p.z);
  });
  if (story.tick(dt, impact)) {
    stress += 20;
    story.note(ui.failed);
  }
  const [gx, gz] = story.target,
    gy = land.height(gx, gz);
  runner.body.visible = !!(story.step?.end || story.step?.search);
  runner.body.position.set(gx, gy, gz);
  runner.animate(dt, story.step?.end ? 3 : 0);
  beacon.visible = !!story.step && !story.step.search;
  beacon.position.set(gx, gy + 3.1 + Math.sin(now * 0.003) * 0.28, gz);
  beacon.rotation.y = now * 0.002;
  display.prompt(x, z, yaw, ride, nearby(), stress);
  if (now - lastMap > 65) {
    map.update(x, z, yaw);
    lastMap = now;
  }
  if (now - autosave > 10000 && !check) {
    save();
    autosave = now;
  }
  const clock =
    String(Math.floor(hour)).padStart(2, "0") +
    ":" +
    String(Math.floor((hour % 1) * 60)).padStart(2, "0");
  set(
    "money",
    "<span>◷　" +
      clock +
      "</span><em>" +
      story.state.cash +
      " €</em><div><small>" +
      ui.stress +
      '</small><meter min="0" max="100" value="' +
      Math.round(stress) +
      '"></meter></div>',
  );
  set("speed", ride ? Math.round(Math.abs(speed) * 3.6) + " <i>km/h</i>" : "");
  set("hints", ride ? "" : key("M") + ui.map + "　" + key("P") + ui.pause);
  set(
    "note",
    stress > 55
      ? ui.security
      : map.waypoint
        ? ui.waypoint +
          " · " +
          Math.round(Math.hypot(map.waypoint[0] - x, map.waypoint[1] - z)) +
          " m"
        : "",
  );
  drawDetails?.(floor, daylight, hour);
  renderer.render(scene, camera);
  if (drawDetails && document.body.dataset.detail === "loading")
    document.body.dataset.detail = "ready";
  if (!document.body.dataset.ready) {
    document.body.dataset.ready = "true";
    document.body.dataset.detail = "base";
    if (params.get("quality") !== "base")
      requestAnimationFrame(() => setTimeout(enhance, 750));
    document.body.dataset.at = String(Math.round(performance.now() - start));
  }
  document.body.dataset.heading = String(yaw);
  document.body.dataset.pos = [x, z, y, ride].join();
  if (++frames > 0 && now - stamp >= 1000) {
    document.body.dataset.fps = ((frames * 1000) / (now - stamp)).toFixed(1);
    frames = 0;
    stamp = now;
  }
});
if (import.meta.env.DEV) {
  Object.assign(window, {
    simulation: {
      story,
      place(a: number, b: number, kind = 0, heading = 0) {
        x = a;
        z = b;
        ride = kind;
        speed = jump = gravity = 0;
        yaw = heading;
        tiles.update(a, b);
        return Promise.all([...tiles.pending.values()]).then(() => true);
      },
    },
  });
}
