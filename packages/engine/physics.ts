import R from "@dimforge/rapier3d-compat";
import type { Pt } from "./geo";
export async function physics() {
  await R.init();
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
  );
  const shape = world.createCollider(
    R.ColliderDesc.ball(0.34).setFriction(0),
    body,
  );
  let walls: R.Collider[] = [],
    lastX = 1e6,
    lastZ = 1e6,
    count = -1;
  function sync(
    x: number,
    z: number,
    loaded: Map<string, { blocks: Pt[][] }>,
    extra: Pt[][],
  ) {
    if (Math.hypot(lastX - x, lastZ - z) < 20 && loaded.size === count) return;
    lastX = x;
    lastZ = z;
    count = loaded.size;
    for (const wall of walls) world.removeCollider(wall, false);
    walls = [];
    function add(poly: Pt[]) {
      for (let i = 0; i < poly.length; i++) {
        const [a, b] = poly[i],
          [c, d] = poly[(i + 1) % poly.length];
        if (
          Math.min(a, c) > x + 48 ||
          Math.max(a, c) < x - 48 ||
          Math.min(b, d) > z + 48 ||
          Math.max(b, d) < z - 48
        )
          continue;
        const n = Math.hypot(c - a, d - b);
        if (n < 0.08) continue;
        const yaw = -Math.atan2(d - b, c - a) * 0.5;
        walls.push(
          world.createCollider(
            R.ColliderDesc.cuboid(n / 2, 2, 0.07)
              .setTranslation((a + c) / 2, 0, (b + d) / 2)
              .setRotation({ x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) }),
          ),
        );
        if (poly.length === 2) break;
      }
    }
    for (const tile of loaded.values()) tile.blocks.forEach(add);
    extra.forEach(add);
  }
  let current = 0;
  function move(
    x: number,
    z: number,
    dx: number,
    dz: number,
    dt: number,
    ride: number,
    yaw: number,
  ) {
    if (current !== ride) {
      current = ride;
      shape.setShape(
        ride === 1
          ? new R.RoundCuboid(0.79, 0.33, 1.98, 0.15)
          : ride === 0
            ? new R.Ball(0.34)
            : new R.RoundCuboid(0.21, 0.32, ride === 2 ? 0.5 : 0.84, 0.12),
      );
    }
    const half = -yaw * 0.5;
    body.setRotation(
      { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
      true,
    );
    body.setTranslation({ x, y: 0, z }, true);
    body.setLinvel({ x: dx, y: 0, z: dz }, true);
    world.timestep = Math.max(0.001, dt);
    world.step();
    const pos = body.translation(),
      after = body.linvel();
    return { x: pos.x, z: pos.z, lossX: dx - after.x, lossZ: dz - after.z };
  }
  function behind(x: number, z: number, dx: number, dz: number, n: number) {
    const hit = world.castRay(
      new R.Ray({ x, y: 0, z }, { x: dx, y: 0, z: dz }),
      n,
      true,
      undefined,
      undefined,
      shape,
    );
    return hit ? Math.max(0.4, hit.timeOfImpact - 0.24) : n;
  }
  return { sync, move, behind };
}
