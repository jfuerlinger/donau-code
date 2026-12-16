import test from "node:test";
import assert from "node:assert/strict";
import {
  condition,
  damage,
  hitPanel,
  crash,
  performanceFor,
  vehicleKind,
} from "../packages/gameplay/vehicles.ts";
test("Aufprallrichtung dreht sich mit dem Fahrzeug", () => {
  assert.equal(hitPanel(0, 0, -1), "front");
  assert.equal(hitPanel(0, -1, 0), "left");
  assert.equal(hitPanel(Math.PI / 2, 0, 1), "right");
  assert.equal(hitPanel(Math.PI / 2, -1, 0), "rear");
});
test("Parkrempler bleiben folgenlos, stärkere Treffer mindern Antrieb und Lenkung", () => {
  const a = condition(),
    b = condition();
  assert.equal(crash(a, 1, "front", 2), 0);
  assert.ok(crash(a, 1, "front", 17) > crash(b, 1, "front", 8));
  crash(a, 1, "left", 12);
  const fast = performanceFor(1, b),
    slow = performanceFor(1, a);
  for (const key of ["max", "acceleration", "steering"])
    assert.ok(fast[key] > slow[key]);
  assert.equal(b.left, 0);
});
test("Schaden pro Fahrzeug, Panne und Reparatur, alte Speicherstände", () => {
  assert.deepEqual(condition({ left: -3, right: NaN }), condition());
  for (const kind of [1, 2, 3]) {
    const d = condition();
    crash(d, kind, "front", 8);
    crash(d, kind, "rear", 35);
    assert.equal(damage(d), 100);
    assert.equal(crash(d, kind, "left", 40), 0);
    assert.equal(
      performanceFor(kind, condition(JSON.parse(JSON.stringify(d)))).max,
      0,
    );
    Object.assign(d, condition());
    assert.ok(performanceFor(kind, d).max > 0);
  }
  assert.deepEqual([-1, 0, 1, 2, 3, 11].map(vehicleKind), [0, 1, 2, 3, 1, 1]);
});
