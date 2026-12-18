import { z } from "zod";
const uuid = z.string().uuid();
export const pagination = z
  .object({
    id: uuid.optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: uuid.optional(),
    after: z.coerce.number().int().nonnegative().optional(),
  })
  .strict();
export const reportInput = z
  .object({
    client_report_id: uuid,
    territory_id: uuid,
    incident_type_id: uuid,
    description: z.string().trim().min(10).max(3000),
    location_reference: z.string().trim().min(3).max(300),
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
  })
  .strict()
  .refine(
    (v) => (v.longitude === undefined) === (v.latitude === undefined),
    "Proporciona ambas coordenadas",
  );
export const reviewInput = z
  .object({
    decision: z.enum(["approve", "reject", "request_info"]),
    reason: z.string().trim().min(3).max(500),
    expected_version: z.number().int().positive(),
    public_content: z.string().trim().min(10).max(2000).optional(),
    public_location_reference: z.string().trim().min(3).max(300).optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.decision !== "approve" ||
      !!(v.public_content && v.public_location_reference),
    "Requiere contenido público y referencia revisados",
  );
export const transitionInput = z
  .object({
    expected_version: z.number().int().positive(),
    reason: z.string().trim().min(3).max(500),
    title: z.string().trim().min(5).max(160).optional(),
    instructions: z.string().trim().min(10).max(2000).optional(),
    valid_until: z.iso.datetime({ offset: true }).optional(),
  })
  .strict();
export const alertInput = z
  .object({
    territory_id: uuid,
    publication_id: uuid.optional(),
    title: z.string().trim().min(5).max(160),
    instructions: z.string().trim().min(10).max(2000),
    severity: z.enum(["information", "warning", "danger"]),
    valid_until: z.iso.datetime({ offset: true }),
  })
  .strict();
export const roleInput = z
  .object({
    territory_id: uuid,
    roles: z
      .array(z.enum(["citizen", "reviewer", "publisher", "administrator"]))
      .max(4)
      .refine((v) => new Set(v).size === v.length),
  })
  .strict();
export const subscriptionInput = z
  .object({
    subscriptions: z
      .array(
        z
          .object({
            territory_id: uuid,
            community: z.boolean(),
            alerts: z.boolean(),
          })
          .strict(),
      )
      .max(20)
      .refine((v) => new Set(v.map((x) => x.territory_id)).size === v.length),
  })
  .strict();
export const corroborationInput = z
  .object({
    description: z.string().trim().min(10).max(1000),
    observed_at: z.iso
      .datetime({ offset: true })
      .refine(
        (v) => Date.parse(v) <= Date.now() + 60000,
        "Fecha futura no permitida",
      ),
  })
  .strict();
export const editInput = z
  .object({
    description: z.string().trim().min(10).max(3000),
    expected_version: z.number().int().positive(),
  })
  .strict();
