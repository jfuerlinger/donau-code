import * as T from "three/webgpu";
import { group, bake, part, human, vehicle } from "./models";
import type { Land, Pt } from "./geo";
function route(points: Pt[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    );
  const total = lengths.at(-1)!;
  function at(d: number) {
    const f = d % (2 * total),
      dist = Math.min(f, 2 * total - f);
    let j = 1;
    while (lengths[j] < dist) j++;
    const [a, b] = points[j - 1],
      [u, v] = points[j],
      k = (dist - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
    const yaw = Math.atan2(u - a, b - v) + (f > total ? Math.PI : 0);
    return { a: a + (u - a) * k, b: b + (v - b) * k, yaw };
  }
  return { at, total, points };
}
export function activity(
  root: T.Group,
  land: Land,
  clearRoute?: (path: Pt[]) => boolean,
) {
  const roads = land.data.roads
    .filter(([w]) => w >= 7)
    .map((r) => route(r[2]))
    .filter((r) => r.total > 62 && (!clearRoute || clearRoute(r.points)));
  const walks = land.data.roads
    .filter(([w]) => w <= 4)
    .map((r) => route(r[2]))
    .filter((r) => r.total > 26 && (!clearRoute || clearRoute(r.points)));
  const rails = land.data.tracks.map(route).sort((a, b) => b.total - a.total);
  const people = Array.from({ length: 10 }, (_, i) =>
    human(root, [0xe48056, 0x563883, 0xd4bf47, 0x395492][i % 4], false),
  );
  const guard = human(root, 0xe5e944, false);
  const cars = Array.from({ length: 9 }, (_, i) =>
    vehicle(root, 1, [0x485772, 0xe7d6af, 0x328c92, 0xba405c][i % 4]),
  );
  const tram = group(root);
  part(tram, 0xf5ebd6, 0, 1.68, 0, 2.4, 3.2, 15);
  part(tram, 0x28334d, 0, 2, 0, 2.44, 1.27, 15.1);
  part(tram, 0xdd4d38, 0, 0.76, 0, 2.47, 0.66, 15.2);
  for (let i = -6; i <= 6; i += 2)
    part(tram, 0xf8ebdd, 0, 2, i, 2.46, 1.3, 0.14);
  bake(tram);
  let ox = Infinity,
    oz = Infinity,
    clock = 0,
    traffic: ReturnType<typeof route>[] = [],
    paths: typeof traffic = [],
    track: typeof traffic = [],
    cool = 0;
  const distance = (x: number, z: number) => (r: (typeof roads)[number]) =>
    Math.min(...r.points.map(([a, b]) => (a - x) ** 2 + (b - z) ** 2));
  function update(
    x: number,
    z: number,
    dt: number,
    stress: number,
    speed: number,
  ) {
    if (Math.hypot(x - ox, z - oz) > 100) {
      ox = x;
      oz = z;
      const d = distance(x, z);
      const nearest = (a: typeof roads, n: number) =>
        a
          .filter((r) => d(r) < 160000)
          .sort((i, j) => d(i) - d(j))
          .slice(0, n);
      traffic = nearest(roads, cars.length);
      paths = nearest(walks, people.length);
      track = nearest(
        rails.filter((r) => r.total > 50),
        1,
      );
    }
    clock += dt;
    cool -= dt;
    let impact = false;
    function move(
      m: T.Group,
      r: (typeof roads)[number],
      velocity: number,
      i: number,
      lane = 0,
    ) {
      m.visible = !!r;
      if (!r) return;
      const { a, b, yaw } = r.at(clock * velocity + i * 17.64);
      const u = a + Math.cos(yaw) * lane,
        v = b + Math.sin(yaw) * lane;
      m.position.set(u, land.height(u, v), v);
      m.rotation.y = -yaw;
      if (
        Math.hypot(u - x, v - z) < (velocity > 4 ? 2 : 1.15) &&
        cool < 0 &&
        Math.abs(speed) > 2
      ) {
        impact = true;
        cool = 2;
      }
    }
    cars.forEach((car, i) => move(car, traffic[i], 7 + i * 0.23, i, 1.43));
    people.forEach((p, i) => {
      move(p.body, paths[i], 1.6, i);
      p.animate(dt, 1.6);
    });
    move(tram, track[0], 9, 0);
    if (stress > 55 && !guard.body.visible)
      guard.body.position.set(x + 7, 0, z + 8);
    guard.body.visible = stress > 55;
    if (guard.body.visible) {
      const p = guard.body.position,
        yaw = Math.atan2(x - p.x, p.z - z);
      guard.body.rotation.y = -yaw;
      p.x += Math.sin(yaw) * dt * 3;
      p.z -= Math.cos(yaw) * dt * 3;
      p.y = land.height(p.x, p.z);
      guard.animate(dt, 3);
    }
    return impact;
  }
  return { update, people: [...people, guard], cars };
}
