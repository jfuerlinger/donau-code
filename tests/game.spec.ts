import { test, expect } from "@playwright/test";
test("Die Stadt startet vor den Fototexturen und bleibt beim Wechsel spielbar", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 800, height: 450 });
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/detail/road.webp", async (route) => {
    await gate;
    await route.continue();
  });
  const requested = page.waitForRequest("**/detail/road.webp", {
    timeout: 45000,
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 20000,
  });
  await requested;
  await expect(page.locator("body")).not.toHaveAttribute("data-models", /.+/);
  const body = page.locator("body");
  await expect(body).toHaveAttribute("data-detail", "loading");
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-pos", /,1$/, { timeout: 10000 });
  resume();
  await expect(body).toHaveAttribute("data-detail", "ready", {
    timeout: 65000,
  });
  await expect(body).toHaveAttribute("data-pos", /,1$/);
  // A filtered canvas must not cover the interaction controls after the upgrade.
  await page.locator('#prompt [data-key="KeyE"]').click({ timeout: 15000 });
  await expect(body).toHaveAttribute("data-pos", /,0$/, { timeout: 15000 });
  await expect(body).toHaveAttribute("data-models", /^[1-9]/, {
    timeout: 30000,
  });
  await expect(page.locator("#source a").first()).toHaveAttribute(
    "href",
    "https://3d.linz.at/",
  );
  await page.screenshot({ path: "test-results/game.jpg" });
  expect(errors).toEqual([]);
});
test("Mit fehlender Fototextur einsteigen, fahren und aussteigen", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.route("**/detail/road.webp", (route) => route.abort());
  await page.goto("/");
  const body = page.locator("body");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 25000 });
  await expect(body).toHaveAttribute("data-detail", "fallback", {
    timeout: 20000,
  });
  const position = async () =>
    (await body.getAttribute("data-pos"))!.split(",").map(Number);
  const [x, z] = await position();
  await page.keyboard.press("e");
  await expect.poll(async () => (await position())[3]).toBe(1);
  await page.keyboard.down("w");
  await expect
    .poll(
      async () => {
        const [a, b] = await position();
        return Math.hypot(x - a, z - b);
      },
      { timeout: 12000 },
    )
    .toBeGreaterThan(6);
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect.poll(async () => (await position())[3]).toBe(0);
});

test("Höhenkarte zeigt Geländehöhe, Vergleichslink und Kartenwechsel", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.goto("/?quality=base");
  await page.waitForSelector("body[data-ready]", { timeout: 40000 });
  await page.keyboard.press("t");
  await expect(page.locator("#elevation")).toHaveText(/Gelände 25\d m/, {
    timeout: 15000,
  });
  await expect(page.locator(".atlas a").last()).toHaveAttribute(
    "href",
    "https://de-at.topographic-map.com/map-ktwt6/Linz/",
  );
  const chart = page.locator("#chart canvas");
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.02, box.y + box.height * 0.98);
  await expect(page.locator("#elevation")).toHaveText(/Gelände 3\d\d m/);
  await page.locator('.layers [data-key="KeyM"]').click();
  await expect(page.locator("#elevation")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("#overlay")).toBeHidden();
});
