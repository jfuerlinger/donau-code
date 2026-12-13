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
  assert.equal(map.heights.length, 291);
  assert.ok(
    map.heights.every(
      (row) => row.length === 281 && row.every(Number.isFinite),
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
  assert.equal(input.heights.length, 41);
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
