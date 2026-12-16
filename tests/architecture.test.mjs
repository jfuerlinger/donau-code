import test from "node:test";
import assert from "node:assert/strict";
import { staircase } from "../packages/engine/stairs.ts";
import { frontage, hipRoof } from "../packages/engine/frontage.ts";

test("Tritt und Podest stimmen über sechs Läufe mit der Gehfläche überein", () => {
  const stairs = staircase(-68.5, -39, 4.58, 19.07, 6, 14, 1.28);
  assert.equal(stairs.height(-70), stairs.bottom);
  assert.ok(stairs.run > 0.27 && stairs.rise < 0.18);
  let last = stairs.bottom;
  for (const { steps, to, level, platform } of stairs.sections) {
    for (const { front, back, height } of steps) {
      assert.equal(stairs.height(front + 0.0001), height);
      assert.equal(stairs.height(back - 0.0001), height);
      assert.ok(Math.abs(height - last - stairs.rise) < 1e-8);
      last = height;
    }
    if (platform) assert.equal(stairs.height(to + platform / 2), level);
  }
  assert.equal(stairs.height(-38), stairs.top);
  assert.throws(() => staircase(0, 4, 0, 2, 3, 7, 2), RangeError);
});
const ring = [
  [0, 0],
  [120, 0],
  [120, 80],
  [0, 80],
];
test("Außenrichtung und Fensterraster bleiben bei umgedrehter Wand gleich", () => {
  const wall = [
    [0, 0, 30],
    [0, 0, 180],
    [120, 0, 180],
    [120, 0, 30],
  ];
  for (const face of [wall, [...wall].reverse()]) {
    const { grid } = frontage(
      face,
      [
        [
          [200, 0],
          [210, 0],
          [210, 10],
        ],
        ring,
      ],
      () => 5,
      0,
      "residential",
    );
    assert.equal(grid.dx, -1);
    assert.equal(grid.x, 6);
    assert.equal(grid.width, 12);
    assert.equal(grid.columns, 4);
    assert.equal(grid.base, 5);
    assert.equal(grid.floors * grid.storey, 13);
  }
  assert.equal(
    frontage(
      wall,
      [
        [
          [200, 0],
          [210, 0],
          [210, 10],
        ],
        ring,
      ],
      () => 0,
      0,
      "office",
    ),
    undefined,
  );
});
test("Schräge Wand mit kurzem Zwischenstück behält die gesamte Länge", () => {
  const wall = [
    [0, 0, 20],
    [1, 0, 20],
    [120, 90, 20],
    [120, 90, 150],
    [0, 0, 150],
  ];
  const { grid } = frontage(
    wall,
    [
      [
        [0, 0],
        [120, 90],
        [0, 90],
      ],
    ],
    () => 2,
    0,
    "office",
  );
  assert.equal(grid.width, 15);
  assert.ok(grid.dx < 0 && grid.dz < 0);
});
test("Walmdach behält Traufkontur und Gesamthöhe, Sonderformen bleiben unangetastet", () => {
  const faces = hipRoof(ring, 160, 20);
  assert.equal(faces.length, 4);
  assert.deepEqual(
    faces.map((f) => f[0]),
    ring.map(([x, z]) => [x, z, 140]),
  );
  assert.equal(Math.max(...faces.flat().map((v) => v[2])), 160);
  assert.equal(hipRoof([...ring, [0, 60]], 160, 20), undefined);
  assert.equal(
    hipRoof(
      [
        [0, 0],
        [120, 0],
        [150, 80],
        [30, 80],
      ],
      160,
      20,
    ),
    undefined,
  );
});
