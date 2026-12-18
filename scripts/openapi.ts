import { readFileSync, writeFileSync } from "node:fs";
import YAML from "yaml";
import { z } from "zod";
import * as inputs from "../src/shared/validation";
const spec = YAML.parse(readFileSync("contracts/openapi.yaml", "utf8"));
for (const [name, schema] of Object.entries(inputs)) {
  spec.components.schemas[name] = z.toJSONSchema(schema, {
    unrepresentable: "any",
  });
}
type Def = [string, string, string, string | null, boolean, string?];
const defs: Def[] = [
  ["get", "config", "Configuración pública", null, true],
  ["get", "territories", "Territorios sintéticos", null, true],
  ["get", "incident-types", "Catálogo configurable", null, true],
  ["get", "weather", "Último pronóstico centralizado y antigüedad", null, true],
  ["get", "community-reports", "Proyecciones aprobadas visibles", null, true],
  [
    "get",
    "community-reports/{id}",
    "Detalle de proyección aprobada",
    null,
    true,
  ],
  ["get", "alerts", "Comunicaciones publicadas e histórico", null, true],
  ["get", "alerts/{id}", "Comunicación e historial publicado", null, true],
  ["get", "me", "Identidad y capacidades vigentes", null, false],
  [
    "post",
    "reports",
    "Recepción privada idempotente",
    "reportInput",
    false,
    "report.create",
  ],
  ["get", "me/reports", "Reportes del autor", null, false, "report.read_own"],
  [
    "get",
    "me/reports/{id}",
    "Detalle privado propio e historial",
    null,
    false,
    "report.read_own",
  ],
  [
    "patch",
    "me/reports/{id}",
    "Corrección privada; nueva revisión",
    "editInput",
    false,
    "report.create",
  ],
  [
    "get",
    "admin/reports",
    "Cola limitada a territorios asignados",
    null,
    false,
    "report.read_assigned",
  ],
  [
    "get",
    "admin/reports/{id}",
    "Detalle de revisión territorial",
    null,
    false,
    "report.read_assigned",
  ],
  [
    "post",
    "admin/reports/{id}/review",
    "Decisión transaccional; aprobar no emite alerta",
    "reviewInput",
    false,
    "report.approve / report.reject / report.request_info",
  ],
  [
    "post",
    "admin/community-reports/{id}/withdraw",
    "Retiro público con auditoría",
    "transitionInput",
    false,
    "community.withdraw",
  ],
  [
    "post",
    "community-reports/{id}/corroborations",
    "Aportación privada pendiente de revisión",
    "corroborationInput",
    false,
    "report.corroborate",
  ],
  [
    "post",
    "admin/alerts",
    "Borrador independiente",
    "alertInput",
    false,
    "alert.create",
  ],
  ...["publish", "update", "cancel"].map(
    (op) =>
      [
        "post",
        `admin/alerts/{id}/${op}`,
        `Alerta: ${op} con expected_version`,
        "transitionInput",
        false,
        `alert.${op}`,
      ] as Def,
  ),
  [
    "get",
    "me/inbox",
    "Bandeja persistente; after es cursor monotónico",
    null,
    false,
  ],
  [
    "put",
    "me/subscriptions",
    "Reemplazo de preferencias propias",
    "subscriptionInput",
    false,
    "subscription.manage_own",
  ],
  [
    "get",
    "admin/users",
    "Perfiles de demostración y asignaciones autorizadas",
    null,
    false,
    "user.manage",
  ],
  [
    "put",
    "admin/users/{id}/role-assignments",
    "Reemplazo de roles en territorio; sin cambio propio",
    "roleInput",
    false,
    "role.assign",
  ],
  [
    "post",
    "me/push-subscriptions",
    "Registro consentido; envío simulado",
    null,
    false,
  ],
  [
    "delete",
    "me/push-subscriptions/{id}",
    "Eliminar destino propio",
    null,
    false,
  ],
  [
    "post",
    "media/uploads",
    "PENDIENTE: archivos privados, sin implementación",
    null,
    false,
  ],
  [
    "post",
    "media/uploads/{id}/complete",
    "PENDIENTE: finalización y validación real",
    null,
    false,
  ],
];
spec.paths = {};
for (const [method, path, summary, schema, isPublic, permission] of defs) {
  const pending = path.startsWith("media/");
  const parameters: unknown[] = [];
  if (path.includes("{id}"))
    parameters.push({
      name: "id",
      in: "path",
      required: true,
      schema: { type: "string", format: "uuid" },
    });
  if (
    method === "get" &&
    !path.includes("{id}") &&
    ![
      "config",
      "me",
      "weather",
      "territories",
      "incident-types",
      "admin/users",
    ].includes(path)
  ) {
    parameters.push({
      name: "limit",
      in: "query",
      schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
    });
    parameters.push(
      path === "me/inbox"
        ? {
            name: "after",
            in: "query",
            schema: { type: "integer", minimum: 0 },
            description: "sequence exclusive; ascending persisted order",
          }
        : {
            name: "cursor",
            in: "query",
            schema: { type: "string", format: "uuid" },
            description:
              "UUID exclusive; ascending order. Last item ID is next cursor.",
          },
    );
  }
  if (path === "reports")
    parameters.push({
      name: "Idempotency-Key",
      in: "header",
      required: true,
      schema: { type: "string", format: "uuid" },
      description:
        "Must equal client_report_id. Same normalized payload replays the original receipt; different content returns 409.",
    });
  const responses: Record<string, unknown> = {};
  if (!pending)
    responses[method === "post" ? "201" : "200"] = {
      description:
        "Operación confirmada. Fechas UTC; visualización America/La_Paz.",
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["data", "request_id"],
            properties: {
              data: {
                description: "Proyección de dominio; ver modelos de respuesta",
                oneOf: [
                  { type: "array", items: { type: "object" } },
                  { type: "object" },
                ],
              },
              request_id: { type: "string", format: "uuid" },
            },
          },
        },
      },
    };
  for (const [code, description] of Object.entries({
    401: "Sesión ausente o inválida",
    403: "Permiso, territorio u origen rechazados",
    404: "No encontrado o no accesible por política de privacidad",
    409: "Versión, idempotencia o unicidad en conflicto",
    413: "Cuerpo supera 16 KiB",
    422: "Entrada inválida",
    429: "Límite de mutaciones por sesión (60/minuto, proceso local)",
    501: "Capacidad pendiente; no modifica datos",
    503: "Dependencia no disponible",
  }))
    responses[code] = {
      description,
      content: {
        "application/json": { schema: { $ref: "#/components/schemas/Error" } },
      },
    };
  const operation: Record<string, unknown> = {
    summary,
    operationId: `${method}_${path.replace(/[^a-z0-9]+/gi, "_")}`,
    security: isPublic ? [] : [{ bearerAuth: [] }],
    parameters,
    responses,
    "x-permission": permission ?? "authenticated owner/public",
    "x-implemented": !pending,
  };
  if (schema)
    operation.requestBody = {
      required: true,
      content: {
        "application/json": {
          schema: { $ref: `#/components/schemas/${schema}` },
        },
      },
    };
  const key = `/v1/${path}`;
  spec.paths[key] ??= {};
  spec.paths[key][method] = operation;
}
spec.components.schemas.pushInput = {
  type: "object",
  additionalProperties: false,
  required: ["subscription"],
  properties: {
    subscription: {
      type: "object",
      required: ["endpoint", "keys"],
      properties: {
        endpoint: { type: "string", format: "uri", pattern: "^https://" },
        keys: {
          type: "object",
          required: ["p256dh", "auth"],
          properties: {
            p256dh: { type: "string", maxLength: 300 },
            auth: { type: "string", maxLength: 100 },
          },
        },
      },
    },
  },
};
spec.paths["/v1/me/push-subscriptions"].post.requestBody = {
  required: true,
  content: {
    "application/json": { schema: { $ref: "#/components/schemas/pushInput" } },
  },
};
const id = { type: "string", format: "uuid" },
  time = { type: "string", format: "date-time" },
  text = { type: "string" },
  version = { type: "integer", minimum: 1 };
const object = (
  properties: Record<string, unknown>,
  required = Object.keys(properties),
) => ({ type: "object", required, properties });
spec.components.schemas.Publication = object({
  id,
  territory_id: id,
  reviewed_version: version,
  public_content: text,
  public_location_reference: text,
  reviewed_at: time,
  version,
  label: text,
});
spec.components.schemas.Report = object(
  {
    id,
    author_id: id,
    territory_id: id,
    incident_type_id: id,
    description: text,
    location_reference: text,
    status: {
      enum: [
        "received",
        "under_review",
        "needs_info",
        "approved",
        "rejected",
        "closed",
      ],
    },
    version,
    created_at: time,
    history: {
      type: "array",
      items: object({
        id,
        report_id: id,
        status: text,
        version,
        reason: { type: ["string", "null"] },
        created_at: time,
      }),
    },
  },
  [
    "id",
    "territory_id",
    "description",
    "location_reference",
    "status",
    "version",
    "created_at",
  ],
);
spec.components.schemas.Alert = object({
  id,
  territory_id: id,
  publication_id: { type: ["string", "null"], format: "uuid" },
  title: text,
  instructions: text,
  severity: { enum: ["information", "warning", "danger"] },
  valid_until: time,
  state: { enum: ["published", "cancelled"] },
  version,
  issuer: text,
  created_at: time,
  history: {
    type: "array",
    items: object({
      version,
      snapshot: { type: "object" },
      reason: text,
      created_at: time,
    }),
  },
});
spec.components.schemas.InboxItem = object({
  id,
  sequence: { type: "integer", minimum: 1 },
  kind: text,
  entity_id: id,
  version,
  created_at: time,
});
spec.components.schemas.Territory = object({
  id,
  name: text,
  demonstration: { const: true },
});
spec.components.schemas.IncidentType = object({
  id,
  code: text,
  name: text,
  enabled: { type: "boolean" },
});
spec.components.schemas.Weather = object(
  {
    status: text,
    provider: text,
    demonstration: { type: "boolean" },
    fetched_at: time,
    valid_at: time,
    age_seconds: { type: "integer", minimum: 0 },
    stale: { type: "boolean" },
    payload: object({
      source: text,
      kind: { const: "modeled_forecast" },
      issued_at: { type: "null" },
      requested_point: object({
        latitude: { type: "number" },
        longitude: { type: "number" },
      }),
      grid_point: object({
        latitude: { type: "number" },
        longitude: { type: "number" },
      }),
      units: { type: "object", additionalProperties: text },
      hourly: {
        type: "object",
        additionalProperties: {
          type: "array",
          items: { type: ["number", "string", "null"] },
        },
      },
      daily: {
        type: "object",
        additionalProperties: {
          type: "array",
          items: { type: ["number", "string", "null"] },
        },
      },
    }),
  },
  ["status"],
);
for (const [path, item] of Object.entries(spec.paths) as [
  string,
  Record<string, Record<string, unknown>>,
][]) {
  for (const [method, operation] of Object.entries(item)) {
    if (!operation["x-implemented"]) continue;
    let schema: unknown = { type: "object" };
    const list = (name: string) => ({
      type: "array",
      items: { $ref: `#/components/schemas/${name}` },
    });
    if (method === "get") {
      if (path.includes("community-reports"))
        schema = path.includes("{id}")
          ? { $ref: "#/components/schemas/Publication" }
          : list("Publication");
      else if (path.includes("/alerts"))
        schema = path.includes("{id}")
          ? { $ref: "#/components/schemas/Alert" }
          : list("Alert");
      else if (path.includes("/reports"))
        schema = path.includes("{id}")
          ? { $ref: "#/components/schemas/Report" }
          : list("Report");
      else if (path.endsWith("/inbox")) schema = list("InboxItem");
      else if (path.endsWith("/territories")) schema = list("Territory");
      else if (path.endsWith("/incident-types")) schema = list("IncidentType");
      else if (path.endsWith("/weather"))
        schema = { $ref: "#/components/schemas/Weather" };
      else if (path.endsWith("/users"))
        schema = {
          type: "array",
          items: object({
            id,
            display_name: text,
            assignments: { type: "array", items: { type: "object" } },
          }),
        };
    } else if (path === "/v1/reports" || method === "patch")
      schema = { $ref: "#/components/schemas/Report" };
    const responses = operation.responses as Record<
      string,
      { content?: Record<string, { schema: unknown }> }
    >;
    const success = responses[method === "post" ? "201" : "200"];
    if (success?.content)
      success.content["application/json"].schema = object({
        data: schema,
        request_id: id,
      });
  }
}
writeFileSync("contracts/openapi.yaml", YAML.stringify(spec));
console.log("OpenAPI actualizado con rutas implementadas y pendientes.");
