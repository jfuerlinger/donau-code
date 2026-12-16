import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
// Real vehicle steering via the standard Gamepad API, without resetting position.
const path = JSON.parse(readFileSync("tests/strecke.json"));
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
mkdirSync("test-results", { recursive: true });
try {
  await page.goto(
    (process.argv[2] ?? "http://127.0.0.1:5173/") + "?view=drive",
  );
  await page.waitForSelector("body[data-ready]");
  await page.keyboard.press("e");
  await page.evaluate((path) => {
    let i = 1;
    window.routeState = { index: 1, minY: Infinity, maxY: -Infinity };
    navigator.getGamepads = () => {
      const [x, z, y] = document.body.dataset.pos.split(",").map(Number);
      const yaw = +document.body.dataset.heading;
      if (i >= path.length) return [];
      const [a, b] = path[i],
        dist = Math.hypot(x - a, z - b);
      const diff = Math.atan2(a - x, z - b) - yaw;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
      const accel = Math.max(
        0.18,
        Math.min(0.96, dist / 25, 0.96 - Math.abs(turn) * 0.86),
      );
      const steering = Math.min(1, Math.max(-1, turn * 6));
      if (dist < 4.2) i++;
      const state = window.routeState;
      state.index = i;
      state.minY = Math.min(state.minY, y);
      state.maxY = Math.max(state.maxY, y);
      // Use the ordinary gamepad repair action after a breakdown in traffic.
      const stalled =
        document.querySelector("#speed .health b")?.textContent === "0%";
      const buttons = [];
      if (stalled) buttons[14] = { pressed: true, value: 1 };
      return [{ buttons, axes: [steering, stalled ? 0 : -accel, 0, 0] }];
    };
  }, path);
  await page.waitForFunction((n) => window.routeState.index >= n, path.length, {
    timeout: 210000,
  });
  const stats = await page.evaluate(() => window.routeState);
  assert.ok(stats.minY > 0 && stats.maxY < 25);
  console.log(stats);
} finally {
  await page.screenshot({ path: "test-results/urfahr.jpg" });
  await browser.close();
}
