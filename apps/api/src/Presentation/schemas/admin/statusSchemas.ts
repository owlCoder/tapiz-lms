import { z } from "zod";

const id = z.coerce.number().int().positive();
const severitySchema = z.enum(["minor", "major", "critical"]);
const incidentStatusSchema = z.enum(["investigating", "identified", "monitoring", "resolved"]);

export const statusLangQuerySchema = z.object({
  lang: z.enum(["sr", "en", "fr", "hu", "sr-Cyrl"]).optional(),
});
export type SupportedLang = NonNullable<z.infer<typeof statusLangQuerySchema>["lang"]>;

export const uptimeQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(30),
});

export const incidentIdParamSchema = z.object({ id: id });
export const updateIdParamSchema = z.object({ id: id });

export const createIncidentBodySchema = z.object({
  title: z.string().trim().min(1),
  severity: severitySchema.optional(),
  status: incidentStatusSchema.optional(),
  updates: z.array(z.object({ message: z.string().trim().min(1) })).optional(),
});
export type CreateIncidentBody = z.infer<typeof createIncidentBodySchema>;

export const updateIncidentBodySchema = z.object({
  title: z.string().trim().min(1).optional(),
  severity: severitySchema.optional(),
  status: incidentStatusSchema.optional(),
  resolvedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "resolvedAt mora biti validan datum" }).nullable().optional(),
  translations: z.record(z.string(), z.string()).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });
export type UpdateIncidentBody = z.infer<typeof updateIncidentBodySchema>;

export const createIncidentUpdateBodySchema = z.object({
  message: z.string().trim().min(1),
});
export type CreateIncidentUpdateBody = z.infer<typeof createIncidentUpdateBodySchema>;

export const updateIncidentUpdateBodySchema = z.object({
  message: z.string().trim().min(1).optional(),
  translations: z.record(z.string(), z.string()).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });
export type UpdateIncidentUpdateBody = z.infer<typeof updateIncidentUpdateBodySchema>;
