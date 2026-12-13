import { canvas, trace, type Land, type Pt } from "../../packages/engine/geo";
import { get, key, set, ui, btn } from "./hud";
import type { Story } from "../../packages/gameplay/quests";
export function atlas(
  land: Land,
  cfg: { bounds: number[]; pois: Record<string, number[]> },
  story: Story,
) {
  const [l, t, r, b] = cfg.bounds,
    w = r - l,
    h = b - t,
    base = canvas(w, h);
  base.translate(-l, -t);
  base.fillStyle = "#21293f";
  base.fillRect(l, t, w, h);
  for (const [color, areas] of [
    ["#294b49", land.data.green],
    ["#18618d", land.data.water],
  ] as const) {
    base.fillStyle = color;
    for (const p of areas) {
      trace(base, p);
      base.fill();
    }
  }
  base.lineCap = "round";
  for (const [width, , p] of land.data.roads) {
    trace(base, p);
    base.strokeStyle =
      width < 3 ? "#3b465b" : width < 6 ? "#727993" : "#d7cdbf";
    base.lineWidth = Math.max(width, 3);
    base.stroke();
  }
  const small = canvas(400, 400);
  const frame = document.createElement("div");
  frame.id = "mini";
  frame.append(small.canvas);
  frame.insertAdjacentHTML("beforeend", "<b>N</b>");
  get("hud").append(frame);
  let waypoint: Pt | undefined;
  function mark(
    c: CanvasRenderingContext2D,
    x: number,
    z: number,
    radius: number,
    color: string,
  ) {
    c.beginPath();
    c.arc(x, z, radius, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "#191932";
    c.lineWidth = radius * 0.29;
    c.stroke();
  }
  function paint(
    c: CanvasRenderingContext2D,
    x: number,
    z: number,
    yaw: number,
    mini: boolean,
    debug = false,
    blocks: Pt[][] = [],
  ) {
    c.save();
    c.fillStyle = "#19192a";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    const scale = mini ? 1.12 : c.canvas.width / w;
    if (mini) c.translate(200, 200);
    c.scale(scale, scale);
    c.translate(mini ? -x : -l, mini ? -z : -t);
    c.drawImage(debug ? land.image : base.canvas, l, t, w, h);
    if (debug) {
      c.lineWidth = 1.6;
      c.strokeStyle = "#ffe641";
      for (const [, , p] of land.data.roads) {
        trace(c, p);
        c.stroke();
      }
      c.strokeStyle = "#00ffdd";
      c.fillStyle = "#0dfad331";
      for (const p of blocks) {
        trace(c, p);
        c.closePath();
        c.stroke();
        c.fill();
      }
    }
    const unit = 1 / scale;
    for (const [title, [a, b]] of Object.entries(cfg.pois)) {
      mark(c, a, b, mini ? 7 : 10 * unit, "#ffb095");
      if (!mini) {
        c.font = "bold " + 23 * unit + "px sans-serif";
        c.fillStyle = "white";
        c.lineWidth = 6 * unit;
        c.strokeStyle = "#17172c";
        c.strokeText(title, a + 12 * unit, b);
        c.fillText(title, a + 12 * unit, b);
      }
    }
    function dest([a, b]: Pt, color: string) {
      const d = Math.hypot(a - x, b - z),
        k = mini ? Math.min(1, (166 * unit) / d) : 1;
      c.beginPath();
      c.strokeStyle = color;
      c.moveTo(x, z);
      c.lineTo(a, b);
      c.lineWidth = 3 * unit;
      c.setLineDash([9 * unit, 7 * unit]);
      c.stroke();
      c.setLineDash([]);
      mark(c, x + (a - x) * k, z + (b - z) * k, 13 * unit, color);
    }
    if (story.step) dest(story.target, "#55ffd4");
    if (waypoint) dest(waypoint, "#ff709f");
    c.translate(x, z);
    c.rotate(yaw);
    c.scale(unit, unit);
    trace(c, [
      [0, -21],
      [15, 16],
      [0, 9],
      [-15, 16],
    ]);
    c.closePath();
    c.lineWidth = 5;
    c.strokeStyle = "#172134";
    c.stroke();
    c.fillStyle = "white";
    c.fill();
    c.restore();
  }
  function open(
    x: number,
    z: number,
    yaw: number,
    debug: boolean,
    blocks: Pt[][],
  ) {
    const overlay = get("overlay");
    overlay.hidden = false;
    set(
      "overlay",
      '<section class="atlas"><div class="eyebrow">' +
        (debug ? ui.debug : ui.map) +
        "　 /　" +
        ui.tap +
        '</div><div id="chart"></div><small>© OpenStreetMap · 3d.linz.at · Land OÖ · basemap.at</small>' +
        btn("delete", ui.remove) +
        btn("close", ui.back) +
        "</section>",
    );
    const c = canvas(w, h),
      holder = get("chart");
    holder.replaceChildren(c.canvas);
    let zoom = 1,
      center = [0.5, 0.5];
    const draw = () => paint(c, x, z, yaw, false, debug, blocks);
    c.canvas.onwheel = (e) => {
      e.preventDefault();
      const rect = c.canvas.getBoundingClientRect();
      center = [
        (e.clientX - rect.x) / rect.width,
        (e.clientY - rect.y) / rect.height,
      ];
      zoom = Math.max(1, Math.min(6, zoom * (e.deltaY < 0 ? 1.4 : 0.714)));
      c.canvas.style.transformOrigin = center
        .map((v) => v * 100 + "%")
        .join(" ");
      c.canvas.style.transform = "scale(" + zoom + ")";
    };
    c.canvas.onclick = (e) => {
      const rect = c.canvas.getBoundingClientRect();
      waypoint = [
        l + ((e.clientX - rect.x) * w) / rect.width,
        t + ((e.clientY - rect.y) * h) / rect.height,
      ];
      draw();
    };
    draw();
  }
  function update(x: number, z: number, yaw: number) {
    if (waypoint && Math.hypot(x - waypoint[0], z - waypoint[1]) < 7)
      waypoint = undefined;
    paint(small, x, z, yaw, true);
  }
  return {
    open,
    update,
    clear: () => (waypoint = undefined),
    get waypoint() {
      return waypoint;
    },
  };
}
