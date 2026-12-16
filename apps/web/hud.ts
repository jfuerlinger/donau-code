import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import text from "./de.json";
import type { Story } from "../../packages/gameplay/quests";
export const ui = text;
export const get = (id: string) => document.getElementById(id)!;
export const sources =
  '© OpenStreetMap · Datenquelle: <a href="https://3d.linz.at/" target="_blank" rel="noopener">3d.linz.at</a> · Land OÖ · <a href="https://basemap.at/" target="_blank" rel="noopener">basemap.at</a>';
const logo =
  '<svg width="48" height="38" viewBox="0 0 48 38"><path fill="#ff8062" d="M5 19a17 17 0 0 1 34 0Z"/><path stroke="#56f4d0" stroke-width="4" fill="none" d="M1 25Q8 19 17 24T34 24L45 18M2 33Q8 27 17 32T34 32L45 26"/></svg>';
export const escapeHTML = (v: string) =>
  v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const btn = (key: string, label: string) =>
  '<button data-key="' + key + '">' + label + "</button>";
export const key = (k: string) => "<kbd>" + k + "</kbd>";
export function set(id: string, html: string) {
  if (get(id).dataset.content !== html) {
    get(id).innerHTML = html;
    get(id).dataset.content = html;
  }
}
export function hud(story: Story) {
  get("hud").innerHTML =
    '<div id="brand">' +
    logo +
    '<strong>DONAU <i>CODE</i></strong></div><div id="mission" class="plate"></div><div id="money" class="plate"></div><div id="toast"></div><div id="prompt"></div><div id="source">' +
    sources +
    "</div>";
  const overlay = get("overlay");
  function prompt(
    x: number,
    z: number,
    yaw: number,
    ride: number,
    near: number,
    stress: number,
  ) {
    const q = story.quest,
      s = story.step,
      [a, b] = story.target,
      d = Math.round(Math.hypot(x - a, z - b));

    const arrow =
      '<b class="arrow" style="transform:rotate(' +
      (Math.atan2(a - x, z - b) - yaw) +
      'rad)">↑</b>';
    const goal = s?.search && d < 45 ? text.search : arrow + " " + d + " m";
    set(
      "mission",
      q
        ? '<div class="eyebrow">' +
            (q.side ? text.side : text.main) +
            " &nbsp; / &nbsp; " +
            String(story.state.id + 1).padStart(2, "0") +
            "</div><h2>" +
            escapeHTML(q.title) +
            "</h2><p>" +
            escapeHTML(s.goal) +
            '</p><div class="target">' +
            goal +
            (q.limit
              ? "　◷ " + Math.ceil(q.limit - story.state.elapsed) + " s"
              : "") +
            (s.fragile
              ? "　" + text.notebook + " " + story.state.damage + "%"
              : "") +
            "</div>"
        : text.done,
    );
    set("toast", story.timer > 0 ? story.message : "");
    const interact = ride
      ? text.exit
      : near
        ? (near === 1 ? text.enter : text.mount) +
          " · " +
          text.vehicles[near - 1]
        : "";
    set(
      "prompt",
      [
        s && d <= s.radius ? btn("KeyF", key("F") + text.open) : "",
        interact ? btn("KeyE", key("E") + interact) : "",
        !ride
          ? btn("KeyG", key("G") + text.garage)
          : btn("KeyM", key("M") + text.map),
        btn("KeyJ", key("J") + text.log),
      ].join(""),
    );
    if (story.dialog) {
      const choices = s.circuit
        ? [
            ...s.circuit.map(
              (w, i) => (story.mask & (1 << i) ? "● " : "○ ") + w,
            ),
            text.check,
          ]
        : (s.choices ?? [text.next]);
      overlay.hidden = false;
      set(
        "overlay",
        '<section><div class="eyebrow">' +
          escapeHTML(q.title) +
          "</div><h2>" +
          escapeHTML(s.line) +
          "</h2>" +
          choices
            .map((v, i) =>
              btn("Digit" + (i + 1), key(String(i + 1)) + escapeHTML(v)),
            )
            .join("") +
          "</section>",
      );
    }
  }
  function log() {
    overlay.hidden = false;
    set(
      "overlay",
      "<section><h2>" +
        text.log +
        "</h2>" +
        story.list
          .map((q, i) =>
            btn(
              "quest" + i,
              (story.state.done.includes(i)
                ? "✓ "
                : i === story.state.id
                  ? "◆ "
                  : i !== story.main && !q.side
                    ? "· "
                    : "→ ") +
                escapeHTML(q.title) +
                "　" +
                q.reward +
                " €",
            ),
          )
          .join("") +
        "</section>",
    );
  }
  return { prompt, log, overlay };
}
