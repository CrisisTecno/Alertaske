import { test, expect } from "@playwright/test";

test("Enviar alertas conserva el riesgo elegido durante el recorrido", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: "Enviar alertas", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tipos de alerta" })).toBeVisible();
  await page.screenshot({ path: "docs/evidencias/tipos-reporte.png", fullPage: true });
  await page.getByRole("button", { name: /Lluvia intensa/ }).click();
  await expect(page.getByText("Lluvia intensa", { exact: true }).first()).toBeVisible();
  await page.getByLabel("Referencia del incidente").fill("Sector de demostración");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("¿Qué observaste?").fill("Demostración: lluvia intensa observada en el sector.");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("heading", { name: "3. Archivos" })).toBeVisible();
  await page.getByRole("button", { name: "Revisar antes de enviar" }).click();
  await expect(page.getByRole("heading", { name: "Revisa tu reporte privado" })).toBeVisible();
  await expect(page.getByText("Demostración: lluvia intensa observada en el sector.")).toBeVisible();
});

test("El catálogo cambia entre familias y permite cambiar de riesgo", async ({ page }) => {
  await page.goto("/reportar");
  await page.getByRole("button", { name: /Geodinámico/ }).click();
  await expect(page.getByRole("button", { name: /Deslizamiento/ })).toBeVisible();
  await page.getByRole("button", { name: /Deslizamiento/ }).click();
  await expect(page.getByText("Deslizamiento", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Cambiar" }).click();
  await page.getByRole("button", { name: /Hidrometeorológico/ }).click();
  await page.getByRole("button", { name: /Tormenta eléctrica/ }).click();
  await expect(page.getByText("Tormenta eléctrica", { exact: true }).first()).toBeVisible();
});
