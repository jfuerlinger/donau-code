import { test, expect } from "@playwright/test";
test("Stadt startet", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true", {
    timeout: 20000,
  });
  await page.keyboard.press("w");
  await page.screenshot({ path: "test-results/game.jpg" });
  expect(errors).toEqual([]);
});
test("Einsteigen, fahren, aussteigen", async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  await expect(body).toHaveAttribute("data-ready", "true", { timeout: 25000 });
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
