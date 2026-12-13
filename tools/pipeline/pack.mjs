import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { MeshoptEncoder } from "meshoptimizer/encoder";
const folder = "public/" + process.argv[2] + "/";
const read = (name) =>
  JSON.parse(gunzipSync(readFileSync(folder + name + ".bin")));
await MeshoptEncoder.ready;
for (const tile of read("map").tiles) {
  const rows = read(tile);
  if (!Array.isArray(rows)) continue;
  const coords = [];
  const faces = rows.map((rec) => {
    if (rec.length === 3) return rec;
    const [type, outline, ...layers] = rec;
    return [
      type,
      outline,
      ...layers.map((layer) =>
        layer.map((face) => {
          for (const [x, z, y] of face) coords.push(x, z, y, 0);
          return face.length;
        }),
      ),
    ];
  });
  if (!coords.length) continue;
  if (coords.some((v) => Math.abs(v) > 32767)) throw Error(tile);
  const bytes = new Uint8Array(new Int16Array(coords).buffer);
  const count = coords.length / 4;
  const data = Buffer.from(
    MeshoptEncoder.encodeVertexBuffer(bytes, count, 8),
  ).toString("base64");
  writeFileSync(
    folder + tile + ".bin",
    gzipSync(JSON.stringify({ faces, count, data }), { level: 9 }),
  );
}
