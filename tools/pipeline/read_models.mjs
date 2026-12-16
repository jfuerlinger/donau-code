import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { decode } from "../../packages/engine/decode.mjs";
const read = (k) =>
  JSON.parse(
    gunzipSync(readFileSync("public/" + process.argv[2] + "/" + k + ".bin")),
  );
for (const k of read("map").tiles)
  console.log(JSON.stringify([k, await decode(read(k))]));
