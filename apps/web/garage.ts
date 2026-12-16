import type * as T from "three/webgpu";
import type { Land, Pt } from "../../packages/engine/geo";
import type { physics } from "../../packages/engine/physics";
import type { activity } from "../../packages/engine/ambient";
import { shadow } from "../../packages/engine/models";
import { deform, steam } from "../../packages/engine/wear";
import {
  condition,
  damage,
  crash,
  hitPanel,
  vehicleKind,
  type Damage,
} from "../../packages/gameplay/vehicles";

export function garage(
  root: T.Group,
  owned: T.Group[],
  crowd: ReturnType<typeof activity>,
  land: Land,
  phys: Awaited<ReturnType<typeof physics>>,
  bounds: number[],
  stairs?: (x: number, z: number) => boolean,
) {
  const vehicles = [...owned, ...crowd.cars];
  const states = vehicles.map(() => condition());
  const smoke = steam(root);
  const shadows = owned.map((_, i) => shadow(root, i === 0 ? 4.7 : 1.8));
  const rendered = vehicles.map(() => ({
    mesh: undefined as T.Object3D | undefined,
    wear: 0,
  }));
  const parked = (i: number) =>
    i < owned.length || crowd.claimed.has(vehicles[i]);
  const model = (i: number) => vehicles[i];
  function restore(rows?: { wear: Damage; parked?: number[] }[]) {
    vehicles.forEach((v, i) => {
      const row = rows?.[i];
      states[i] = condition(row?.wear);
      const pos = row?.parked;
      if (
        i >= owned.length &&
        Array.isArray(pos) &&
        pos.length === 3 &&
        pos.every(Number.isFinite)
      ) {
        const [x, z, r] = pos;
        v.position.set(x, land.height(x, z), z);
        v.rotation.y = r;
        v.visible = true;
        crowd.claimed.add(v);
      }
    });
  }
  function snapshot() {
    return vehicles.map((v, i) => ({
      wear: states[i],
      parked:
        i >= owned.length && parked(i)
          ? [v.position.x, v.position.z, v.rotation.y]
          : undefined,
    }));
  }
  function nearby(x: number, z: number, only = -1) {
    let best = 4.65,
      index = -1;
    const y = land.height(x, z);
    vehicles.forEach((v, i) => {
      if (
        (only !== -1 && only !== i) ||
        !v.visible ||
        Math.abs(v.position.y - y) > 1.65
      )
        return;
      const dx = v.position.x - x,
        dz = v.position.z - z;
      const dist = Math.hypot(dx, dz);
      if (
        dist < best &&
        (dist < 0.1 ||
          phys.behind(x, z, dx / dist, dz / dist, dist) >= dist - 0.18)
      ) {
        best = dist;
        index = i;
      }
    });
    return index;
  }
  function valid(x: number, z: number, base: number, margin: number) {
    const [l, t, r, b] = bounds,
      y = land.height(x, z);
    return (
      x > l + margin &&
      z > t + margin &&
      x < r - margin &&
      z < b - margin &&
      y >= -0.5 &&
      Math.abs(y - base) < 1.02 &&
      !stairs?.(x, z)
    );
  }
  function exit(
    x: number,
    z: number,
    yaw: number,
    active: number,
  ): Pt | undefined {
    const base = land.height(x, z);
    for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
      const u = Math.sin(yaw + angle),
        v = -Math.cos(yaw + angle);
      const len =
        vehicleKind(active) === 1
          ? Math.abs(angle) === Math.PI / 2
            ? 1.58
            : 2.86
          : 1.47;
      const a = x + len * u,
        b = z + len * v;
      if (
        valid(a, b, base, 3) &&
        phys.behind(x, z, u, v, len + 0.7) > len &&
        !vehicles.some(
          (m, i) =>
            i !== active &&
            m.visible &&
            Math.hypot(m.position.x - a, m.position.z - b) <
              (vehicleKind(i) === 1 ? 1.48 : 0.74),
        )
      )
        return [a, b];
    }
  }
  // Prefer the road in front of Alex. Probe all corners and the path from
  // the player so delivery never jumps through a wall.
  function deliver(i: number, x: number, z: number, yaw: number) {
    const base = land.height(x, z);
    const half = i === 0 ? 2.36 : 1.16,
      side = i === 0 ? 1.13 : 0.46;
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const angle = yaw + (turn * Math.PI) / 4,
        u = Math.sin(angle),
        v = -Math.cos(angle);
      const a = x + u * (half + 1.4),
        b = z + v * (half + 1.4);
      if (
        vehicles.some(
          (m, j) =>
            j !== i &&
            m.visible &&
            Math.hypot(a - m.position.x, b - m.position.z) <
              half + (vehicleKind(j) === 1 ? 2.3 : 1),
        )
      )
        continue;
      let clear = valid(a, b, base, 4);
      for (const s of [-side, 0, side])
        for (const d of [-half, 0, half]) {
          const p = a + u * d - v * s,
            q = b + v * d + u * s,
            l = Math.hypot(p - x, q - z);
          if (
            !valid(p, q, base, 3) ||
            phys.behind(x, z, (p - x) / l, (q - z) / l, l + 0.4) < l
          )
            clear = false;
        }
      if (!clear) continue;
      vehicles[i].position.set(a, land.height(a, b), b);
      vehicles[i].rotation.y = -angle;
      return true;
    }
    return false;
  }
  function claim(i: number) {
    if (i >= owned.length) crowd.claimed.add(vehicles[i]);
  }
  function hit(i: number, dx: number, dz: number, closing: number) {
    const panel = hitPanel(-vehicles[i].rotation.y, dx, dz);
    const points = crash(states[i], vehicleKind(i), panel, closing);
    return { panel, points };
  }
  // Two overlapping circles approximate each parked car. Ignore separating
  // contacts so reversing away from a collision remains possible.
  function obstruction(
    active: number,
    x: number,
    z: number,
    nx: number,
    nz: number,
    yaw: number,
  ) {
    const car = vehicleKind(active) === 1;
    for (let i = 0; i < vehicles.length; i++) {
      if (active === i || !parked(i)) continue;
      const other = vehicles[i],
        p = other.position,
        otherCar = vehicleKind(i) === 1;
      if (
        Math.hypot(p.x - nx, p.z - nz) > 5 ||
        Math.abs(p.y - land.height(x, z)) > 1.8
      )
        continue;
      for (const a of car ? [-1, 1] : [0])
        for (const b of otherCar ? [-1, 1] : [0]) {
          const dx =
            p.x - b * Math.sin(other.rotation.y) - nx - a * Math.sin(yaw);
          const dz =
            p.z - b * Math.cos(other.rotation.y) - nz + a * Math.cos(yaw);
          const length = Math.hypot(dx, dz);
          const approach = (nx - x) * dx + (nz - z) * dz;
          if (
            length < (car ? 0.96 : 0.44) + (otherCar ? 0.96 : 0.44) &&
            approach > 0
          )
            return { i, dx, dz, closing: approach / length };
        }
    }
  }
  function update(x: number, z: number, now: number) {
    let nearest = Infinity,
      smoker = -1;
    vehicles.forEach((m, i) => {
      const wear = damage(states[i]),
        prev = rendered[i];
      if (wear !== prev.wear || (wear && prev.mesh !== m.children[0])) {
        deform(m, vehicleKind(i) === 1, states[i]);
        prev.mesh = m.children[0];
        prev.wear = wear;
      }
      const p = m.position;
      if (i < owned.length) shadows[i].position.set(p.x, p.y + 0.065, p.z);
      if (wear >= 55 && vehicleKind(i) === 1 && m.visible) {
        const dist = Math.hypot(x - p.x, z - p.z);
        if (dist < nearest) {
          nearest = dist;
          smoker = i;
        }
      }
    });
    smoke(vehicles[smoker], smoker < 0 ? 0 : damage(states[smoker]), now);
  }
  return {
    vehicles,
    model,
    states,
    nearby,
    exit,
    claim,
    deliver,
    hit,
    obstruction,
    restore,
    snapshot,
    update,
    parked,
  };
}
