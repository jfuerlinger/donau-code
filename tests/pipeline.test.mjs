import { decode } from "../packages/engine/decode.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
const region = "linz";
const read = (k) =>
  JSON.parse(gunzipSync(readFileSync("public/" + region + "/" + k + ".bin")));
const map = read("map");
test("Höhenraster vollständig, Straßennetz und Fluss vorhanden", () => {
  assert.equal(map.heights.length, 581);
  assert.ok(
    map.heights.every(
      (row) => row.length === 561 && row.every(Number.isFinite),
    ),
  );
  assert.ok(map.roads.length > 9000 && map.water.length > 0);
  assert.ok(
    map.roads.some(
      ([w, b, p]) =>
        b && w >= 7 && p.some(([x, z]) => Math.hypot(x + 909, z - 225) < 2),
    ),
  );
});
test("Kacheln dekodierbar, Stadtmodell und Ergänzungen", async () => {
  const counts = [0, 0];
  for (const key of map.tiles)
    for (const rec of await decode(read(key))) counts[rec.length - 3]++;
  assert.ok(counts[0] > 0 && counts[1] > 3000);
});

test("Testregion Urfahr mit eigener Pipeline-Ausgabe", async () => {
  const input = JSON.parse(gunzipSync(readFileSync("public/urfahr/map.bin")));
  assert.equal(input.heights.length, 81);
  assert.ok(input.tiles.length > 0 && input.tiles.length < map.tiles.length);
  for (const key of input.tiles)
    assert.ok(
      (
        await decode(
          JSON.parse(gunzipSync(readFileSync("public/urfahr/" + key + ".bin"))),
        )
      ).length,
    );
});

for (const city of ["linz", "urfahr"])
  test(
    city + " · Fotodreiecke liegen auf den zugeordneten Wänden und Dächern",
    async () => {
      const folder = "public/" + city + "/";
      const index = JSON.parse(readFileSync(folder + "photos/index.json"));
      const data = (name) =>
        JSON.parse(gunzipSync(readFileSync(folder + name + ".bin")));
      let total = 0;
      for (const [key, counts] of Object.entries(index)) {
        const records = await decode(data(key));
        const patches = data("photos/" + key);
        const img = readFileSync(folder + "photos/" + key + ".webp");
        assert.equal(img.toString("ascii", 8, 12), "WEBP");
        let faces = 0,
          walls = 0;
        for (const [row, changes] of Object.entries(patches)) {
          const model = records[row];
          assert.equal(model.length, 4);
          const original = model[2].concat(model[3]);
          for (const [id, tri] of Object.entries(changes)) {
            const points = new Set(original[id].map((p) => p.join()));
            assert.ok(tri.length && tri.length % 15 === 0);
            for (let i = 0; i < tri.length; i += 5) {
              assert.ok(points.has(tri.slice(i, i + 3).join()));
              for (const v of tri.slice(i + 3, i + 5))
                assert.ok(Number.isInteger(v) && v >= 0 && v <= 65535);
            }
            if (+id < model[2].length) walls++;
            faces++;
          }
        }
        assert.deepEqual(counts, [Object.keys(patches).length, faces, walls]);
        total += walls;
      }
      assert.ok(total > (city === "linz" ? 15000 : 900));
    },
  );

test("Das Relief deckt auch das südwestliche Kartenblatt ab", () => {
  const relief = read("relief");
  assert.equal(relief.length, map.heights.length);
  for (const row of relief) {
    assert.equal(row.length, map.heights[0].length);
    assert.ok(row.every((n) => Number.isInteger(n) && n > 2300 && n < 3500));
  }
  assert.ok(relief[570][10] > 3000);
  assert.ok(map.heights[570][10] > 50);
  assert.ok(Math.abs(relief[430][170] / 10 - 259.5) < 1);
  assert.ok(map.heights[365][138] > 8);
});
