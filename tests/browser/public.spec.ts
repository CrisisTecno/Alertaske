import { test, expect } from "@playwright/test";
test("consulta invitada, teclado, mapa, educación y manifiesto", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Pronóstico meteorológico" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Saltar al contenido" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page
      .getByRole("navigation", { name: "Navegación principal" })
      .getByRole("link"),
  ).toHaveCount(4);
  await page.screenshot({
    path: "docs/evidencias/inicio-invitado.png",
    fullPage: true,
  });
  const cdp = await context.newCDPSession(page);
  const manifest = await cdp.send("Page.getAppManifest");
  expect(manifest.errors).toEqual([]);
  expect(JSON.parse(manifest.data ?? "{}").display).toBe("standalone");
  await page.goto("/clima");
  await expect(
    page.getByRole("heading", { name: "Pronóstico por hora y siete días" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto("/mapa");
  await expect(page.getByLabel("Mapa base de Guanay")).toBeVisible();
  await expect(
    page.getByText("Sin sistema remoto integrado.", { exact: false }),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/evidencias/mapa-demo.png",
    fullPage: true,
  });
  await page.goto("/educacion");
  await page.getByText("Reporta sin exponerte", { exact: true }).click();
  await expect(
    page.getByText("Describe lo que observaste desde un lugar seguro.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Mapa de riesgos", exact: true }),
  ).toBeVisible();
});
