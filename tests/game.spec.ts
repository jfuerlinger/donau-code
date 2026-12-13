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
