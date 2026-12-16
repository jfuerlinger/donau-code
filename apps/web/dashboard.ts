import { ui, key, set } from "./hud";
import { damage, type Damage } from "../../packages/gameplay/vehicles";

function diagram(d: Damage) {
  const fill = (n: number) => (n >= 25 ? "#ff795e" : n ? "#ffc474" : "#75ebd0");
  return `<svg width="37" height="66" viewBox="0 0 42 74" aria-hidden="true">
 <g stroke="#0c1726" stroke-width="1.5" stroke-linejoin="round">
 <path fill="${fill(d.front)}" d="M5 19 6 8Q7 3 21 3T36 8L37 19 32 22H10Z"/>
 <path fill="${fill(d.left)}" d="M5 19 10 23 12 49 5 56 4 29 1 29 1 25 5 24Z"/>
 <path fill="${fill(d.right)}" d="M37 19 32 23 30 49 37 56 38 29 41 29 41 25 37 24Z"/>
 <path fill="${fill(d.rear)}" d="M5 56 12 50H30L37 56V66Q37 71 21 71T5 66Z"/>
 <path fill="#879bad" d="M10 22H32L30 50H12Z"/>
 <path fill="#f3f6f7" d="M12 30H30V46H12Z"/>
 <path fill="#28384d" d="M9 59 12 50H30L33 59Z"/>
 </g></svg>`;
}

export function dashboard(
  ride: number,
  speed: number,
  kind: number,
  d: Damage | undefined,
  repair: number,
  braking: boolean,
) {
  const wear = d ? damage(d) : 0;
  const km = Math.round(Math.abs(speed) * 3.6);
  const state =
    wear === 100
      ? ui.stalled
      : braking
        ? ui.brake
        : speed < -0.15
          ? ui.reverse
          : km === 0
            ? ui.idle
            : ui.drive;
  const hint = repair
    ? ui.repairing + " " + Math.round(repair * 100) + " %"
    : wear
      ? key("R") + ui.fix
      : ride && km === 0
        ? key("W") + ui.accelerate + "　" + key("A/D") + ui.steer
        : ride
          ? key("␣") +
            ui.brake +
            "　" +
            key("H") +
            (ride === 1 ? ui.horn : ui.bell)
          : "";
  set(
    "speed",
    !d || (!ride && !wear)
      ? ""
      : `<div class="dash ${wear >= 55 ? "critical" : wear ? "worn" : ""}">
 <div class="dashTop">${ui.vehicles[kind - 1]}<span>${ride ? state : ui.parked}</span></div>
 <div class="dashMain"><div>${ride ? `<strong>${km}</strong> <i>${ui.kmh}</i>` : ""}
 <div class="health">${ui.condition}<b>${100 - wear}%</b></div>
 <div class="gauge"><div style="width:${repair ? 100 * repair : 100 - wear}%"></div></div></div>${kind === 1 ? diagram(d) : ""}</div>
 <div class="dashHint">${hint}</div></div>`,
  );
  set(
    "hints",
    ride || wear ? "" : key("M") + ui.map + "　" + key("P") + ui.pause,
  );
}
