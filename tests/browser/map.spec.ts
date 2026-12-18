import { test, expect } from "@playwright/test";

test("el mapa carga su worker desde el mismo origen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const worker = page.waitForEvent("worker", {
    predicate: (candidate) => new URL(candidate.url()).pathname === "/maplibre-worker.mjs",
  });
  await page.goto("/mapa");
  await worker;
  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible();
  const response = await page.request.get("/maplibre-worker.mjs");
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["content-type"]).toContain("javascript");
  expect(errors).toEqual([]);
});
