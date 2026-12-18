import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
// Environment is loaded by runner below; browser sessions never share storage.
import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
async function login(page: Page, name: string) {
  await page.goto("/perfil");
  await page
    .getByLabel("Cuenta de demostración")
    .selectOption(`${name}@demo.guanay.test`);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Cerrar sesión y borrar datos privados locales",
    }),
  ).toBeVisible();
}
test("A privado → revisor → B actualizado sin recargar → publicador → bandejas", async ({
  browser,
}) => {
  test.setTimeout(360000);
  const contextA = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    contextB = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    contextR = await browser.newContext({
      viewport: { width: 1200, height: 900 },
    }),
    contextP = await browser.newContext({
      viewport: { width: 1200, height: 900 },
    });
  const a = await contextA.newPage(),
    b = await contextB.newPage(),
    r = await contextR.newPage(),
    p = await contextP.newPage();
  const unique = `Demostración navegador ${Date.now()}`;
  const publicText = `${unique}: agua acumulada, referencia general revisada`;
  await login(a, "ana");
  await login(b, "beto");
  await login(r, "revisor");
  await login(p, "publicador");
  await b.getByRole("link", { name: "Inicio", exact: true }).click();
  await b.getByRole("link", { name: /Lo que observa la comunidad/ }).click();
  await a.getByRole("link", { name: "Enviar alertas", exact: true }).click();
  await a.getByRole("button", { name: /Lluvia intensa/ }).click();
  await a.getByLabel("Referencia del incidente").fill("Referencia privada de prueba");
  await a.getByRole("button", { name: "Continuar" }).click();
  await a
    .getByLabel("¿Qué observaste?")
    .fill(`${unique}: detalle PRIVADO no difundir`);
  await a.getByRole("button", { name: "Siguiente" }).click();
  await a.getByRole("button", { name: "Revisar antes de enviar" }).click();
  await a.getByRole("button", { name: "Confirmar y enviar" }).click();
  await expect(
    a.getByRole("status").filter({ hasText: "Recibido por el servidor" }),
  ).toBeVisible();
  await expect(
    b.getByText(`${unique}: detalle PRIVADO no difundir`, { exact: true }),
  ).toHaveCount(0);
  await r.getByRole("link", { name: "Abrir gestión operativa" }).click();
  const review = r.locator("article").filter({
    has: r.getByRole("heading", {
      name: `${unique}: detalle PRIVADO no difundir`,
      exact: true,
    }),
  });
  await review.getByLabel("Contenido público aprobado").fill(publicText);
  await review
    .getByLabel("Referencia pública revisada")
    .fill("Zona sintética A");
  await review
    .getByLabel("Motivo de decisión")
    .fill("Revisión de demostración sin datos personales");
  await review
    .getByRole("button", { name: "Aprobar publicación comunitaria" })
    .click();
  await expect(
    b.getByRole("heading", { name: publicText, exact: true }),
  ).toBeVisible();
  await expect(
    b.getByText(`${unique}: detalle PRIVADO no difundir`, { exact: true }),
  ).toHaveCount(0);
  await p.getByRole("link", { name: "Abrir gestión operativa" }).click();
  await p
    .getByLabel("Publicación relacionada")
    .selectOption({ label: publicText.slice(0, 80) });
  await p.getByLabel("Título de alerta").fill(`${unique}: aviso`);
  await p
    .getByLabel("Instrucciones *", { exact: true })
    .fill(
      "Demostración: consultar actualizaciones, ejercicio sin emergencia real.",
    );
  await p
    .getByLabel("Vigencia hasta")
    .fill(new Date(Date.now() + 3600000).toISOString().slice(0, 16));
  await p.getByRole("button", { name: "Guardar borrador de alerta" }).click();
  const [response] = await Promise.all([
    p.waitForResponse(
      (r) => r.url().endsWith("/publish") && r.request().method() === "POST",
    ),
    p.getByRole("button", { name: "Publicar alerta con permiso" }).click(),
  ]);
  expect(response.status()).toBe(201);
  const alertId = (await response.json()).data.id;
  await b.getByRole("link", { name: "Bandeja", exact: true }).click();
  await expect(b.locator(`a[href="/alertas/${alertId}"]`)).toBeVisible();
  await a.getByRole("link", { name: "Bandeja", exact: true }).click();
  await expect(a.locator(`a[href="/alertas/${alertId}"]`)).toBeVisible();
  await a.getByRole("link", { name: "Inicio", exact: true }).click();
  await expect(a.locator("html")).toHaveAttribute("lang", "es");
  expect(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await expect(
    a.getByText("Actualizando información…", { exact: true }),
  ).toHaveCount(0);
  await a.screenshot({
    path: "docs/evidencias/inicio-movil.png",
    fullPage: true,
  });
  await a.getByRole("link", { name: /Lo que observa la comunidad/ }).click();
  await expect(
    a.getByRole("heading", { name: publicText, exact: true }),
  ).toBeVisible();
  await a.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await a.reload();
  await contextA.setOffline(true);
  await a.reload();
  await expect(
    a.getByText("Contenido público guardado", { exact: false }),
  ).toBeVisible();
  await expect(a.getByText(publicText, { exact: false })).toBeVisible();
  await a.screenshot({
    path: "docs/evidencias/cache-sin-red.png",
    fullPage: true,
  });
  await contextA.setOffline(false);
  await Promise.all([
    contextA.close(),
    contextB.close(),
    contextR.close(),
    contextP.close(),
  ]);
});
test("logout purga borradores y cola; manifiesto y navegación accesible", async ({
  page,
}) => {
  await login(page, "ana");
  await page.goto("/reportar");
  await page.getByRole("button", { name: /Lluvia intensa/ }).click();
  await page.getByLabel("Referencia del incidente").fill("Zona A sintética");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("¿Qué observaste?").fill("Demostración: borrador privado que debe borrarse");
  await page.goto("/perfil");
  await page
    .getByRole("button", {
      name: "Cerrar sesión y borrar datos privados locales",
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Ingresar", exact: true }),
  ).toBeVisible();
  const auth = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } },
  );
  const { data, error } = await auth.auth.signInWithPassword({
    email: "beto@demo.guanay.test",
    password: "Guanay-Demo-2026!",
  });
  expect(error).toBeNull();
  expect(data.user).toBeTruthy();
  await page
    .getByLabel("Cuenta de demostración")
    .selectOption("beto@demo.guanay.test");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await page.goto("/reportar");
  await page.getByRole("button", { name: /Lluvia intensa/ }).click();
  await page.getByLabel("Referencia del incidente").fill("Zona A sintética");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByLabel("¿Qué observaste?")).not.toHaveValue(
    "Demostración: borrador privado que debe borrarse",
  );
  const counts = await page.evaluate(
    () =>
      new Promise<number[]>((resolve, reject) => {
        const q = indexedDB.open("guanay-local", 1);
        q.onerror = reject;
        q.onsuccess = () => {
          const db = q.result;
          const tx = db.transaction(["drafts", "queue"]);
          const a = tx.objectStore("drafts").count(),
            b = tx.objectStore("queue").count();
          tx.oncomplete = () => resolve([a.result, b.result]);
        };
      }),
  );
  expect(counts).toEqual([0, 0]);
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest.display).toBe("standalone");
  expect(
    manifest.icons.some((x: { sizes: string }) => x.sizes === "192x192"),
  ).toBeTruthy();
  await expect(
    page
      .getByRole("navigation", { name: "Navegación principal" })
      .getByRole("link"),
  ).toHaveCount(4);
});
