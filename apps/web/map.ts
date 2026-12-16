import { reliefMap } from "./relief";
import { canvas, trace, type Land, type Pt } from "../../packages/engine/geo";
import { get, key, set, ui, btn, sources } from "./hud";
import type { Story } from "../../packages/gameplay/quests";
export function atlas(
  land: Land,
  cfg: {
    id: string;
    sources: { relief?: string };
    bounds: number[];
    pois: Record<string, number[]>;
  },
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
  let relief: Awaited<ReturnType<typeof reliefMap>> | undefined;
  let request: ReturnType<typeof reliefMap> | undefined;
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
    topo = false,
  ) {
    c.save();
    c.fillStyle = "#19192a";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    const scale = mini ? 1.12 : c.canvas.width / w;
    if (mini) c.translate(200, 200);
    c.scale(scale, scale);
    c.translate(mini ? -x : -l, mini ? -z : -t);
    c.drawImage(
      debug ? land.image : topo && relief ? relief.image : base.canvas,
      l,
      t,
      w,
      h,
    );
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
    const unit = mini
      ? 1 / scale
      : w / (c.canvas.getBoundingClientRect().width || 500);
    const labels: [number, number, number][] = [];
    for (const [title, [a, b]] of Object.entries(cfg.pois)) {
      mark(c, a, b, mini ? 7 : 3.2 * unit, "#ffb095");
      if (!mini) {
        c.font = "bold " + 11 * unit + "px sans-serif";
        c.textBaseline = "middle";
        c.fillStyle = "white";
        c.lineWidth = 3.4 * unit;
        c.lineJoin = "round";
        c.strokeStyle = "#17172c";
        const length = c.measureText(title).width;
        const placed = [a + 7 * unit, a - 7 * unit - length].find(
          (left) =>
            left > l &&
            left + length < r &&
            !labels.some(
              ([start, end, level]) =>
                Math.abs(level - b) < 14 * unit &&
                left < end &&
                left + length > start,
            ),
        );
        if (placed === undefined) continue;
        labels.push([placed - 4 * unit, placed + length + 4 * unit, b]);
        c.strokeText(title, placed, b);
        c.fillText(title, placed, b);
      }
    }
    function dest([a, b]: Pt, color: string) {
      const d = Math.hypot(a - x, b - z),
        k = mini ? Math.min(1, (166 * unit) / d) : 1;
      c.beginPath();
      c.strokeStyle = color;
      c.moveTo(x, z);
      c.lineTo(a, b);
      c.lineWidth = (mini ? 3 : 1.75) * unit;
      c.setLineDash([9 * unit, 7 * unit]);
      c.stroke();
      c.setLineDash([]);
      mark(c, x + (a - x) * k, z + (b - z) * k, (mini ? 13 : 5) * unit, color);
    }
    if (story.step) dest(story.target, "#55ffd4");
    if (waypoint) dest(waypoint, "#ff709f");
    c.translate(x, z);
    c.rotate(yaw);
    const marker = mini ? unit : unit * 0.44;
    c.scale(marker, marker);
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
    mode: string,
    blocks: Pt[][],
  ) {
    const debug = mode === "KeyB",
      topo = mode === "KeyT";
    const overlay = get("overlay");
    overlay.dataset.layer = mode;
    overlay.hidden = false;
    set(
      "overlay",
      '<section class="atlas"><div class="eyebrow">' +
        (debug ? ui.debug : topo ? ui.relief : ui.map) +
        "　 /　" +
        ui.tap +
        '</div><div class="layers">' +
        btn("KeyM", key("M") + ui.map) +
        btn("KeyT", key("T") + ui.relief) +
        btn("KeyB", key("B") + ui.debug) +
        '</div><div id="chart"></div>' +
        (topo
          ? '<div class="reading"><output id="elevation"></output><span>' +
            ui.contour +
            '</span></div><div id="scale"></div>'
          : "") +
        "<small>" +
        sources +
        (topo && cfg.sources.relief
          ? ' · <a target="_blank" rel="noopener" href="' +
            cfg.sources.relief +
            '">' +
            ui.reference +
            "</a>"
          : "") +
        '</small><div class="layers">' +
        btn("delete", ui.remove) +
        btn("close", ui.back) +
        "</div></section>",
    );
    const c = canvas(w, h),
      holder = get("chart");
    holder.replaceChildren(c.canvas);
    let zoom = 1,
      center = [0.5, 0.5];
    const draw = () => paint(c, x, z, yaw, false, debug, blocks, topo);
    function point(e: MouseEvent): Pt {
      const rect = c.canvas.getBoundingClientRect();
      return [
        l + ((e.clientX - rect.x) * w) / rect.width,
        t + ((e.clientY - rect.y) * h) / rect.height,
      ];
    }
    if (topo) {
      const readout = get("elevation");
      const show = (a: number, b: number) => {
        if (relief)
          readout.textContent =
            ui.terrainHeight + " " + Math.round(relief.sample(a, b)) + " m";
      };
      c.canvas.onpointermove = (e) => show(...point(e));
      c.canvas.onpointerleave = () => show(...(waypoint ?? [x, z]));
      request ??= reliefMap(cfg.id, cfg.bounds, land);
      request
        .then((result) => {
          relief = result;
          if (!c.canvas.isConnected) return;
          get("scale").innerHTML =
            result.min +
            ' m <i style="background:linear-gradient(to right,' +
            result.gradient +
            ')"></i>' +
            result.max +
            " m";
          show(...(waypoint ?? [x, z]));
          draw();
        })
        .catch(() => {
          request = undefined;
          readout.textContent = ui.reliefError;
        });
    }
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
      draw();
    };
    c.canvas.onclick = (e) => {
      waypoint = point(e);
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
