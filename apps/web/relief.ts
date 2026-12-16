import { canvas, load, trace, type Land } from "../../packages/engine/geo";

// Bare-earth decimetres, independent of the driving surface on bridges.
export async function reliefMap(id: string, bounds: number[], land: Land) {
  const h = await load<number[][]>("/" + id + "/relief.bin");
  const [l, t, r, b] = bounds,
    w = r - l,
    d = b - t;
  const cols = h[0].length - 1,
    rows = h.length - 1;
  const sample = (x: number, z: number) => {
    const u = Math.min(cols, Math.max(0, ((x - l) * cols) / w)),
      v = Math.min(rows, Math.max(0, ((z - t) * rows) / d));
    const i = Math.min(Math.floor(u), cols - 1),
      j = Math.min(Math.floor(v), rows - 1);
    const p = u - i,
      q = v - j;
    return (
      ((1 - q) * ((1 - p) * h[j][i] + p * h[j][i + 1]) +
        q * ((1 - p) * h[j + 1][i] + p * h[j + 1][i + 1])) /
      10
    );
  };
  const min =
    Math.floor(Math.min(...h.map((row) => Math.min(...row))) / 50) * 5;
  const max = Math.ceil(Math.max(...h.map((row) => Math.max(...row))) / 50) * 5;
  const palette = [
    [36, 119, 124],
    [86, 169, 131],
    [178, 199, 125],
    [232, 188, 111],
    [185, 111, 85],
    [245, 230, 210],
  ];
  const chart = canvas(w, d);
  const layer = canvas(cols * 2, rows * 2),
    pixels = layer.createImageData(cols * 2, rows * 2);
  const dx = w / (2 * cols),
    dz = d / (2 * rows);
  for (let j = 0; j < 2 * rows; j++)
    for (let i = 0; i < 2 * cols; i++) {
      const x = l + (i + 0.5) * dx,
        z = t + (j + 0.5) * dz,
        y = sample(x, z);
      const east = sample(x + dx, z),
        south = sample(x, z + dz);
      const slope = (east - y) / dx + (south - y) / dz;
      const band = ((y - min) / (max - min || 1)) * (palette.length - 1);
      const lo = Math.min(Math.floor(band), palette.length - 2),
        f = band - lo;
      const line =
        Math.floor(y / 5) !== Math.floor(east / 5) ||
        Math.floor(y / 5) !== Math.floor(south / 5);
      const light =
        Math.max(0.56, Math.min(1.3, 1 + slope * 1.1)) * (line ? 0.65 : 1);
      const offset = 4 * (i + j * cols * 2);
      for (let c = 0; c < 3; c++)
        pixels.data[offset + c] =
          ((1 - f) * palette[lo][c] + f * palette[lo + 1][c]) * light;
      pixels.data[offset + 3] = 255;
    }
  layer.putImageData(pixels, 0, 0);
  chart.drawImage(layer.canvas, 0, 0, w, d);
  chart.translate(-l, -t);
  chart.fillStyle = "#18618d";
  for (const area of land.data.water) {
    trace(chart, area);
    chart.fill();
  }
  for (const [width, bridge, path] of land.data.roads) {
    if (width < 4 && !bridge) continue;
    trace(chart, path);
    chart.lineWidth = bridge ? width : Math.max(1, width * 0.48);
    chart.strokeStyle = bridge ? "#fff1c8" : "#ffffff75";
    chart.stroke();
  }
  const gradient = palette.map((p) => "rgb(" + p.join(",") + ")").join(",");
  return { image: chart.canvas, sample, min, max, gradient };
}
