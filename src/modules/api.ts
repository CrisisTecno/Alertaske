import { z } from "zod";
import { execute } from "./domain";
import { identity } from "./auth";
import * as v from "../shared/validation";
type Route = {
  method: string;
  pattern: RegExp;
  op: string;
  schema?: z.ZodType;
  public?: boolean;
};
const routes: Route[] = [
  ...[
    "config",
    "territories",
    "incident-types",
    "weather",
    "community-reports",
    "alerts",
  ].map((op) => ({
    method: "GET",
    pattern: new RegExp(`^${op}$`),
    op,
    public: true,
  })),
  ...["community-reports", "alerts"].map((op) => ({
    method: "GET",
    pattern: new RegExp(`^${op}/([\\w-]+)$`),
    op,
    public: true,
  })),
  { method: "GET", pattern: /^me$/, op: "me" },
  {
    method: "POST",
    pattern: /^reports$/,
    op: "reports.create",
    schema: v.reportInput,
  },
  {
    method: "PATCH",
    pattern: /^me\/reports\/([\w-]+)$/,
    op: "reports.edit",
    schema: v.editInput,
  },
  { method: "GET", pattern: /^me\/reports(?:\/([\w-]+))?$/, op: "me.reports" },
  {
    method: "GET",
    pattern: /^admin\/reports(?:\/([\w-]+))?$/,
    op: "admin.reports",
  },
  {
    method: "POST",
    pattern: /^admin\/reports\/([\w-]+)\/review$/,
    op: "reports.review",
    schema: v.reviewInput,
  },
  {
    method: "POST",
    pattern: /^admin\/community-reports\/([\w-]+)\/withdraw$/,
    op: "community.withdraw",
    schema: v.transitionInput,
  },
  {
    method: "POST",
    pattern: /^community-reports\/([\w-]+)\/corroborations$/,
    op: "corroborations.create",
    schema: v.corroborationInput,
  },
  {
    method: "POST",
    pattern: /^admin\/alerts$/,
    op: "alerts.create",
    schema: v.alertInput,
  },
  ...["publish", "update", "cancel"].map((op) => ({
    method: "POST",
    pattern: new RegExp(`^admin/alerts/([\\w-]+)/${op}$`),
    op: `alerts.${op}`,
    schema: v.transitionInput,
  })),
  { method: "GET", pattern: /^me\/inbox$/, op: "me.inbox" },
  {
    method: "PUT",
    pattern: /^me\/subscriptions$/,
    op: "subscriptions.set",
    schema: v.subscriptionInput,
  },
  { method: "GET", pattern: /^admin\/users$/, op: "admin.users" },
  {
    method: "PUT",
    pattern: /^admin\/users\/([\w-]+)\/role-assignments$/,
    op: "roles.set",
    schema: v.roleInput,
  },
  {
    method: "POST",
    pattern: /^me\/push-subscriptions$/,
    op: "push.create",
    schema: z
      .object({
        subscription: z
          .object({
            endpoint: z.url().startsWith("https://"),
            keys: z.object({
              p256dh: z.string().max(300),
              auth: z.string().max(100),
            }),
          })
          .strict(),
      })
      .strict(),
  },
  {
    method: "DELETE",
    pattern: /^me\/push-subscriptions\/([\w-]+)$/,
    op: "push.delete",
  },
];
const budgets = new Map<string, { at: number; n: number }>();
export async function handle(request: Request, path: string[]) {
  const request_id = crypto.randomUUID();
  const fail = (status: number, code: string, message: string, extra = {}) =>
    Response.json(
      { code, message, request_id, ...extra },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  try {
    const name = path.join("/");
    const route = routes.find(
      (r) => r.method === request.method && r.pattern.test(name),
    );
    if (!route)
      return fail(
        501,
        "not_implemented",
        "Contrato pendiente en esta demostración",
      );
    const actor = route.public ? null : await identity(request);
    if (!route.public && !actor)
      return fail(401, "unauthorized", "Inicia sesión");
    if (!["GET", "HEAD"].includes(request.method)) {
      const origin = request.headers.get("origin");
      const url = new URL(request.url);
      const allowedOrigins = new Set([
        url.origin,
        process.env.APP_ORIGIN ?? url.origin,
      ]);
      const originUrl = origin ? new URL(origin) : null;
      const loopbackHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);
      const localAlias =
        process.env.NODE_ENV !== "production" &&
        originUrl &&
        originUrl.protocol === url.protocol &&
        loopbackHosts.has(originUrl.hostname) &&
        loopbackHosts.has(url.hostname);
      if (origin && !allowedOrigins.has(origin) && !localAlias)
        return fail(403, "origin_rejected", "Origen no permitido");
      const key = actor ?? "anonymous";
      const now = Date.now();
      const q = budgets.get(key);
      if (q && now - q.at < 60000) {
        if (++q.n > 60)
          return fail(429, "rate_limited", "Intenta de nuevo en un minuto");
      } else budgets.set(key, { at: now, n: 1 });
      if (budgets.size > 10000)
        for (const [k, q] of budgets) if (now - q.at > 60000) budgets.delete(k);
    }
    const match = name.match(route.pattern);
    let body: Record<string, unknown> = {};
    if (route.schema) {
      const raw = await request.text();
      if (Buffer.byteLength(raw) > 16384)
        return fail(413, "too_large", "Cuerpo demasiado grande");
      body = route.schema.parse(JSON.parse(raw)) as Record<string, unknown>;
    } else
      body = v.pagination.parse(
        Object.fromEntries(new URL(request.url).searchParams),
      );
    if (match?.[1]) body.id = z.string().uuid().parse(match[1]);
    if (
      route.op === "reports.create" &&
      request.headers.get("idempotency-key") !== body.client_report_id
    )
      return fail(
        422,
        "idempotency_key_required",
        "Idempotency-Key debe coincidir con client_report_id",
      );
    let data = await execute(route.op, body, actor);
    if (route.op === "weather" && data.fetched_at) {
      const age = Math.max(
        0,
        (Date.now() - Date.parse(data.fetched_at)) / 1000,
      );
      data = {
        ...data,
        age_seconds: Math.round(age),
        status:
          age > Number(process.env.WEATHER_MAX_AGE_SECONDS ?? 7200)
            ? "Sin información actualizada"
            : data.demonstration
              ? "Demostración · pronóstico simulado"
              : "Pronóstico modelado",
        stale: age > Number(process.env.WEATHER_TTL_SECONDS ?? 1800),
      };
    }
    if (match?.[1] && request.method === "GET" && Array.isArray(data)) {
      if (!data.length) return fail(404, "not_found", "No encontrado");
      data = data[0];
    }
    const headers: Record<string, string> = {
      "Cache-Control": "no-store",
      "X-Request-Id": request_id,
    };
    return Response.json(
      { data, request_id },
      { status: request.method === "POST" ? 201 : 200, headers },
    );
  } catch (error) {
    if (error instanceof z.ZodError)
      return fail(422, "validation_error", "Revisa los campos", {
        field_errors: error.flatten(),
      });
    if (error instanceof SyntaxError)
      return fail(422, "invalid_json", "JSON inválido");
    const e = error as { code?: string; message?: string };
    const status: Record<string, number> = {
      P0401: 401,
      P0403: 403,
      P0404: 404,
      P0409: 409,
      P0422: 422,
      P0501: 501,
      "23505": 409,
      "23503": 422,
      "23514": 422,
      "22P02": 422,
    };
    if (e.code && status[e.code])
      return fail(status[e.code], e.code, e.message ?? "Operación rechazada");
    console.error("API failure", request_id, e.code ?? "unknown");
    return fail(
      503,
      "service_unavailable",
      "Servicio no disponible. Conserva tu borrador.",
    );
  }
}
