import { test, expect } from "@playwright/test";
test("envío sin red conserva UUID y se recibe una sola vez al reconectar", async ({
  page,
  context,
}) => {
  await page.goto("/perfil");
  await page
    .getByLabel("Cuenta de demostración")
    .selectOption("ana@demo.guanay.test");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Cerrar sesión y borrar datos privados locales",
    }),
  ).toBeVisible();
  await page.goto("/reportar");
  const description = `Demostración cola offline ${Date.now()}`;
  await page.getByRole("button", { name: /Lluvia intensa/ }).click();
  await page.getByLabel("Referencia del incidente").fill("Zona A sintética");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("¿Qué observaste?").fill(description);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Revisar antes de enviar" }).click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Confirmar y enviar" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Guardado en este dispositivo; pendiente de envío",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Recibido por el servidor.", { exact: false }),
  ).toHaveCount(0);
  const originalId = await page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const q = indexedDB.open("guanay-local", 1);
        q.onerror = reject;
        q.onsuccess = () => {
          const c = q.result.transaction("queue").objectStore("queue").getAll();
          c.onsuccess = () => resolve(c.result[0].client_report_id);
        };
      }),
  );
  expect(originalId).toMatch(/^[\da-f-]{36}$/);
  await context.setOffline(false);
  await expect(
    page.getByRole("status").filter({ hasText: "Recibido por el servidor" }),
  ).toBeVisible();
  await page.goto("/mis-reportes");
  const report = page.locator("article.my-alerts-entry").filter({ hasText: description });
  await expect(report).toHaveCount(1);
  await expect(
    report.getByText("Recibido · privado", { exact: true }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/evidencias/reporte-recibido.png",
    fullPage: true,
  });
});
