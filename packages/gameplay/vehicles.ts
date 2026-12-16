// Local axes in the vehicle frame. The nose points down local Z.
export const panels = ["front", "rear", "left", "right"] as const;
export type Panel = (typeof panels)[number];
export type Damage = Record<Panel, number>;

export function condition(saved?: Partial<Damage>): Damage {
  const d = { front: 0, rear: 0, left: 0, right: 0 };
  for (const panel of panels) {
    const value = saved?.[panel];
    if (typeof value === "number" && Number.isFinite(value))
      d[panel] = Math.min(100, Math.max(0, Math.round(value)));
  }
  return d;
}
export function damage(d: Damage) {
  return Math.min(100, d.front + d.rear + d.left + d.right);
}
export function hitPanel(yaw: number, dx: number, dz: number): Panel {
  const forward = Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  const right = Math.cos(yaw) * dx + Math.sin(yaw) * dz;
  return Math.abs(forward) >= Math.abs(right)
    ? forward >= 0
      ? "front"
      : "rear"
    : right >= 0
      ? "right"
      : "left";
}
// Closing speed perpendicular to the obstacle, in metres per second.
// Minor parking taps do not damage a vehicle.
export function crash(d: Damage, kind: number, panel: Panel, closing: number) {
  const threshold = kind === 1 ? 3 : 1.75;
  if (closing <= threshold || damage(d) === 100) return 0;
  const severity =
    (closing - threshold) / (kind === 1 ? 29 : kind === 2 ? 7 : 10);
  const points = Math.min(100 - damage(d), Math.ceil(100 * severity ** 1.45));
  d[panel] += points;
  return points;
}
export function performanceFor(kind: number, d: Damage) {
  const wear = damage(d) / 100;
  return {
    max: wear >= 1 ? 0 : [0, 32, 8, 12][kind] * (1 - 0.64 * wear),
    acceleration: [0, 10.5, 3.8, 4.2][kind] * (1 - 0.65 * wear),
    steering: 1.6 * (1 - (0.45 * (d.left + d.right)) / 100),
  };
}
export function vehicleKind(index: number) {
  return index < 0 ? 0 : index === 1 ? 2 : index === 2 ? 3 : 1;
}
