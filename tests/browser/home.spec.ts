import { test, expect } from "@playwright/test";

test("la raíz muestra el inicio de referencia y sus accesos", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Pronóstico meteorológico" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recibe alertas oportunas" })).toBeVisible();
  await expect(page.getByText("Una comunidad.", { exact: false })).toHaveCount(0);
  const navigation = page.getByRole("navigation", { name: "Navegación principal", exact: true });
  await expect(navigation.getByRole("link")).toHaveCount(4);
  await expect(navigation.getByRole("link", { name: "Inicio", exact: true })).toHaveAttribute("aria-current", "page");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "docs/evidencias/inicio-referencia-movil.png", fullPage: true });
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await expect(page.getByRole("navigation", { name: "Menú principal", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Menú principal", exact: true }).getByRole("link", { name: "Aprende con nosotros" }).click();
  await expect(page).toHaveURL(/\/educacion$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Recibe alertas oportunas", exact: false }).click();
  await expect(page).toHaveURL(/\/alertas$/);
  await page.goto("/");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole("heading", { name: "Pronóstico meteorológico" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "docs/evidencias/inicio-referencia-escritorio.png", fullPage: true });
});
