import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5173/?view=test");
  await page.waitForSelector("body[data-ready]");
  for (let n = 0; n < 40; n++) {
    const record = await page.evaluate(async () => {
      const { story, place } = window.simulation;
      const s = story.step;
      if (!s) return null;
      await place(...story.target, s.vehicle || s.park ? 1 : 0);
      return s.circuit
        ? [1, 3, 4]
        : [s.answer === 1 || s.remember || s.recall ? 2 : 1];
    });
    if (!record) break;
    await page.waitForTimeout(260);
    await page.keyboard.press("f");
    await page.locator("#overlay button").first().waitFor({ timeout: 4000 });
    for (const k of record) await page.keyboard.press(String(k));
  }
  const state = await page.evaluate(() => window.simulation.story.state);
  assert.equal(state.done.length, 11);
  console.log(state);
} finally {
  await browser.close();
}
