import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const url = process.argv[2] ?? "http://127.0.0.1:5173/";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 200));
});
mkdirSync("test-results", { recursive: true });
const shot = (name) =>
  page.screenshot({ path: "test-results/" + name + ".jpg", quality: 94 });
const ready = () =>
  page.waitForSelector("body[data-detail=ready]", { timeout: 60000 });
const mode = (kind) =>
  page.waitForFunction(
    (k) => +document.body.dataset.pos.split(",")[3] === k,
    kind,
    { timeout: 6000 },
  );
const pos = () =>
  page.evaluate(() => document.body.dataset.pos.split(",").map(Number));
const moved = ([x, z]) =>
  page.waitForFunction(
    ([a, b]) => {
      const [x, z] = document.body.dataset.pos.split(",").map(Number);
      return Math.hypot(x - a, z - b) > 4;
    },
    [x, z],
    { timeout: 12000 },
  );
const key = (code) => page.keyboard.press(code);
const wear = async () => Number(await page.getAttribute("body", "data-damage"));
try {
  await page.goto(url);
  await ready();
  await shot("vorplatz");
  await page.locator('#prompt [data-key="KeyE"]').click();
  await mode(1);
  for (const kind of [1, 2, 3]) {
    if (kind !== 1) {
      await key("g");
      await page.locator('#overlay [data-key="Digit' + kind + '"]').click();
      await mode(kind);
    }
    const start = await pos();
    await page.keyboard.down("w");
    await moved(start);
    await key("h");
    await shot("fahrt" + kind);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await page.waitForFunction(
      () => document.querySelector("#speed strong")?.textContent === "0",
    );
    await page.keyboard.up("Space");
    await key("e");
    await mode(0);
    console.log("Fahrt und Ausstieg", kind);
  }
  // In this isolated browser context only, use a one-off save to line the
  // car up with a stadium wall. Drive, hit, reload and repair via real inputs.
  await page.addInitScript(() => {
    if (sessionStorage.getItem("test-position")) return;
    const slot = "donau-1-linz";
    const saved = JSON.parse(localStorage.getItem(slot));
    const yaw = -Math.PI + 0.61,
      x = 194 + 104 * Math.sin(0.61),
      z = -562 - 104 * Math.cos(0.61);
    Object.assign(saved, { x, z, yaw, ride: 1, active: 0 });
    saved.parking[0] = [x, z, -yaw];
    localStorage.setItem(slot, JSON.stringify(saved));
    sessionStorage.setItem("test-position", "done");
  });
  await page.reload();
  await ready();
  await mode(1);
  await page.keyboard.down("w");
  await page.waitForFunction(() => +document.body.dataset.damage >= 50, null, {
    timeout: 14000,
  });
  await page.keyboard.up("w");
  const amount = await wear();
  await shot("schaden");
  await page.reload();
  await ready();
  await mode(1);
  assert.equal(await wear(), amount);
  await key("e");
  await mode(0);
  assert.equal(await wear(), amount);
  await page.keyboard.down("r");
  await page.waitForFunction(() =>
    document.querySelector("#speed")?.innerText.includes("Reparatur"),
  );
  await shot("reparatur");
  await page.waitForFunction(() => document.body.dataset.damage === "0", null, {
    timeout: 16000,
  });
  await page.keyboard.up("r");
  await key("e");
  await mode(1);
  const start = await pos();
  await page.keyboard.down("s");
  await moved(start);
  await page.keyboard.up("s");
  console.log("Schaden", amount, "gespeichert, repariert und retour gefahren");
  if (await page.evaluate(() => !!window.simulation)) {
    await page.goto(url + "?view=drive&quality=base");
    await page.waitForSelector("body[data-ready]");
    // A large change of position may load a different set of traffic routes.
    for (let n = 0; n < 5; n++) {
      await page.evaluate(async () => {
        const [p, q] = document.body.dataset.pos.split(",").map(Number);
        const [x, z, r] = window.simulation
          .traffic()
          .sort(
            ([a, b], [c, d]) =>
              Math.hypot(a - p, b - q) - Math.hypot(c - p, d - q),
          )[0];
        await window.simulation.place(
          x + 2 * Math.cos(r),
          z - 2 * Math.sin(r),
          0,
          -r,
        );
      });
      await page.waitForTimeout(300);
      if (Number(await page.getAttribute("body", "data-vehicle")) >= 3) break;
    }
    const id = Number(await page.getAttribute("body", "data-vehicle"));
    assert.ok(id >= 3);
    await key("e");
    await mode(1);
    assert.equal(Number(await page.getAttribute("body", "data-vehicle")), id);
    console.log("Verkehrsauto übernommen", id);
  }
  assert.deepEqual(errors, []);
} catch (error) {
  console.log("Position", await pos(), "Fehler", errors.slice(0, 2));
  await shot("fahrfehler");
  throw error;
} finally {
  await browser.close();
}
