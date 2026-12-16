import { verges } from "./trees";
import * as T from "three/webgpu";
import {
  mix,
  positionLocal,
  uniform,
  texture,
  vec2,
  smoothstep,
  uv,
} from "three/tsl";
import { canvas, trace, type Land, type Pt } from "../geo";

// Store asphalt and paving in R/G, water in B. Yellow marks painted stripes.
// Darker red strokes along the lane encode tyre wear.
type Stroke = {
  p: Pt[];
  width: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};
function stroke(p: Pt[], width: number): Stroke {
  let minX = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxZ = -Infinity;
  for (const [x, z] of p) {
    minX = Math.min(minX, x);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxZ = Math.max(maxZ, z);
  }
  const margin = width * 0.5 + 2;
  return {
    p,
    width,
    minX: minX - margin,
    maxX: maxX + margin,
    minZ: minZ - margin,
    maxZ: maxZ + margin,
  };
}
export function streets(
  land: Land,
  bounds: number[],
  exclude?: (x: number, z: number) => boolean,
) {
  const grass = verges(land, exclude);
  const roads = land.data.roads.map(([w, , p]) => stroke(p, w));
  const tracks = land.data.tracks.map((p) => stroke(p, 2));
  const water = land.data.water.map((p) => stroke(p, 0));
  const [l, t, r, b] = bounds;
  const global = canvas(r - l, b - t);
  const side = 96,
    local = canvas(1536, 1536);
  const draw = (
    c: CanvasRenderingContext2D,
    x: number,
    z: number,
    scale: number,
  ) => {
    const right = x + c.canvas.width / scale,
      bottom = z + c.canvas.height / scale;
    const inside = (s: Stroke) =>
      s.minX < right && s.maxX > x && s.minZ < bottom && s.maxZ > z;
    const items = roads.filter(inside);
    c.setTransform(scale, 0, 0, scale, -x * scale, -z * scale);
    c.fillStyle = "#000";
    c.fillRect(x, z, right - x, bottom - z);
    c.fillStyle = "#00f";
    for (const s of water.filter(inside)) {
      trace(c, s.p);
      c.fill();
    }
    c.lineCap = c.lineJoin = "round";
    function line(width: number, color: string) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    for (const { p, width: w } of items) {
      trace(c, p);
      line(w + 1.6, "#00fa00");
    }
    for (const { p, width: w } of items) {
      if (w < 3) continue;
      trace(c, p);
      line(w + 0.19, "#006600");
      line(w + 0.135, "#00ff00");
      line(w + 0.025, "#006600");
      line(w, "#aa0000");
      line(w - 0.23, "#fc0000");
      // Concentric strokes stay aligned with bends in the OSM centreline.
      for (const k of w >= 6 ? [0.73, 0.27] : [0.48]) {
        line(w * k + 0.42, "#ed0000");
        line(w * k + 0.29, "#c70000");
        line(w * k - 0.23, "#ed0000");
        line(w * k - 0.36, "#fc0000");
      }
    }
    c.lineCap = "butt";
    c.setLineDash([3, 5]);
    for (const { p, width: w } of items)
      if (w >= 6) {
        trace(c, p);
        line(scale === 1 ? 0.55 : 0.135, "#ffff00");
      }
    c.setLineDash([]);
    // Drain covers and patch seams belong to the near material only.
    if (scale > 1)
      for (const { p, width: w } of items) {
        if (w < 6) continue;
        for (let j = 1; j < p.length; j++) {
          const [a, b] = p[j - 1],
            [u, v] = p[j];
          const len = Math.hypot(u - a, v - b);
          for (let d = 9; d < len; d += 33) {
            const x = a + ((u - a) * d - (v - b) * w * 0.19) / len,
              z = b + ((v - b) * d + (u - a) * w * 0.19) / len;
            c.save();
            c.translate(x, z);
            c.rotate(Math.atan2(v - b, u - a));
            c.fillStyle = "#ce0000";
            c.fillRect(-0.59, -0.57, 1.14, 1.12);
            c.beginPath();
            c.arc(0, 0, 0.365, 0, Math.PI * 2);
            c.fillStyle = "#980000";
            c.fill();
            line(0.065, "#ff0000");
            for (let k = -2; k <= 2; k++) {
              c.beginPath();
              c.moveTo(-0.21, k * 0.1);
              c.lineTo(0.21, k * 0.1);
              line(0.054, "#fa0000");
            }
            c.restore();
          }
        }
      }
    for (const { p } of tracks.filter(inside)) {
      trace(c, p);
      line(1.64, "#a00000");
      line(1.55, "#00ff00");
      line(1.39, "#bd0000");
    }
  };
  draw(global, l, t, 1);
  const layer = new T.CanvasTexture(global.canvas),
    near = new T.CanvasTexture(local.canvas);
  layer.anisotropy = near.anisotropy = 4;
  const center = uniform(new T.Vector2());
  const q = positionLocal.xz.sub(center).div(side);
  const fade = smoothstep(0.33, 0.48, q.abs().x.max(q.abs().y));
  const mask = mix(
    texture(near, q.mul(vec2(1, -1)).add(0.5)),
    texture(layer, uv()),
    fade,
  );
  let previous = "";
  function update(x: number, z: number) {
    const a = Math.round(x / 24) * 24,
      b = Math.round(z / 24) * 24;
    if (previous === a + "," + b) {
      grass.refresh(local, x, z, a, b);
      return;
    }
    previous = a + "," + b;
    center.value.set(a, b);
    draw(local, a - side / 2, b - side / 2, local.canvas.width / side);
    grass.refresh(local, x, z, a, b);
    near.needsUpdate = true;
  }
  return { layer, mask, update, blades: grass.mesh };
}

// Tileable fBm in R. The second channel carries cracks, the third fine grain.
export function weathering() {
  const size = 1024,
    c = canvas(size, size);
  let state = 9234;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "white";
  c.fillRect(0, 0, size, size);
  function crack(x: number, y: number, d: number, n: number, width: number) {
    for (let i = 0; i < n; i++) {
      const a = x,
        b = y;
      d += (rand() - 0.5) * 0.8;
      x += Math.sin(d) * (3 + rand() * 9);
      y += Math.cos(d) * (3 + rand() * 9);
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(x, y);
      c.lineWidth = width * 3;
      c.strokeStyle = "#39291b48";
      c.stroke();
      c.lineWidth = width;
      c.strokeStyle = "#1c1c1ce0";
      c.stroke();
      if (width > 1 && rand() < 0.13)
        crack(x, y, d + 1.6, Math.floor(rand() * 16), 0.7);
      if (Math.min(x, y, size - x, size - y) < 16) break;
    }
  }
  for (let i = 0; i < 9; i++)
    crack(
      rand() * 960 + 32,
      rand() * 960 + 32,
      rand() * 6.28,
      30 + rand() * 34,
      1 + rand() * 1.7,
    );
  const img = c.getImageData(0, 0, size, size),
    data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 0;
    data[i + 2] = rand() * 255;
  }
  for (let k = 4; k <= 256; k *= 2) {
    const points = Float32Array.from({ length: k * k }, rand);
    const weight = 90 * Math.pow(4 / k, 0.55);
    for (let y = 0; y < size; y++) {
      const v = (y * k) / size,
        j = Math.floor(v),
        t = v - j,
        a = j * k,
        b = ((j + 1) % k) * k;
      for (let x = 0; x < size; x++) {
        const u = (x * k) / size,
          i = Math.floor(u),
          s = u - i,
          h = (i + 1) % k;
        data[(y * size + x) * 4] +=
          weight *
          ((1 - t) * ((1 - s) * points[a + i] + s * points[a + h]) +
            t * ((1 - s) * points[b + i] + s * points[b + h]));
      }
    }
  }
  c.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(c.canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
