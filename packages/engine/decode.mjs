import { MeshoptDecoder } from "meshoptimizer/decoder";
export async function decode(input) {
  if (!input.faces) return input;
  await MeshoptDecoder.ready;
  const coords = new Int16Array(input.count * 4);
  const bytes = Uint8Array.from(atob(input.data), (c) => c.charCodeAt(0));
  MeshoptDecoder.decodeVertexBuffer(
    new Uint8Array(coords.buffer),
    input.count,
    8,
    bytes,
  );
  let i = 0;
  const result = input.faces.map((rec) => {
    if (rec.length === 3) return rec;
    const [type, outline, ...layers] = rec;
    return [
      type,
      outline,
      ...layers.map((layer) =>
        layer.map((n) =>
          Array.from({ length: n }, () => {
            const point = [coords[i], coords[i + 1], coords[i + 2]];
            i += 4;
            return point;
          }),
        ),
      ),
    ];
  });
  if (i !== coords.length) throw Error("meshopt");
  return result;
}
