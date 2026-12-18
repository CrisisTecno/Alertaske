import { test, expect } from "@playwright/test";
test("respuesta perdida después del commit: reintento conserva un único reporte", async ({
  page,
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
  await page.getByRole("link", { name: "Enviar alertas", exact: true }).click();
  const description = `Demostración respuesta perdida ${Date.now()}`;
  await page.getByRole("button", { name: /Lluvia intensa/ }).click();
  await page.getByLabel("Referencia del incidente").fill("Zona A sintética");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("¿Qué observaste?").fill(description);
  let receiptId = "",
    clientId = "";
  await page.route("**/v1/reports", async (route) => {
    clientId = route.request().postDataJSON().client_report_id;
    const response = await route.fetch();
    expect(response.status()).toBe(201);
    receiptId = (await response.json()).data.id;
    await route.abort("failed");
  });
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Revisar antes de enviar" }).click();
  await page.getByRole("button", { name: "Confirmar y enviar" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Pendiente de envío" }),
  ).toBeVisible();
  expect(receiptId).toBeTruthy();
  const saved = await page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const q = indexedDB.open("guanay-local", 1);
        q.onerror = reject;
        q.onsuccess = () => {
          const r = q.result.transaction("queue").objectStore("queue").getAll();
          r.onsuccess = () => resolve(r.result[0].client_report_id);
        };
      }),
  );
  expect(saved).toBe(clientId);
  await page.unroute("**/v1/reports");
  const [retry] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith("/v1/reports") && r.request().method() === "POST",
    ),
    page.getByRole("button", { name: "Reintentar envío", exact: true }).click(),
  ]);
  expect((await retry.json()).data.id).toBe(receiptId);
  await expect(
    page.getByRole("status").filter({ hasText: "Recibido por el servidor" }),
  ).toBeVisible();
  await expect(
    page.getByRole("alert").filter({ hasText: "Pendiente de envío" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Mis alertas", exact: true }).click();
  await expect(page.locator("article.my-alerts-entry").filter({ hasText: description })).toHaveCount(1);
});
