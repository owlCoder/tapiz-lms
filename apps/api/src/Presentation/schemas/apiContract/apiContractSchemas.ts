import { z } from "zod";

const id = z.coerce.number().int().positive();
const date = z.string().datetime({ offset: true });
export const apiContractStatusSchema = z.enum(["current", "deprecated", "sunset"]);
export const apiChangeTypeSchema = z.enum(["added", "changed", "removed", "deprecated"]);
export const apiContractIdParamSchema = z.object({ id });
export const apiContractChangeIdParamSchema = z.object({ id });
export const apiContractVersionCreateSchema = z.object({
  slug: z.string().min(1).max(80), version: z.string().min(1).max(32), status: apiContractStatusSchema,
  releaseAt: date, deprecationAt: date.nullable().optional(), sunsetAt: date.nullable().optional(),
  migrationUrl: z.string().url().max(500).nullable().optional(), notes: z.string().max(10000).nullable().optional(),
});
export const apiContractVersionPatchSchema = apiContractVersionCreateSchema.partial().omit({ slug: true, version: true });
export const apiContractChangeCreateSchema = z.object({
  path: z.string().min(1).max(255), field: z.string().max(255).nullable().optional(), changeType: apiChangeTypeSchema,
  breaking: z.boolean(), summary: z.string().min(1).max(5000), migrationNotes: z.string().max(10000).nullable().optional(),
});
export const apiContractSubscriptionSchema = z.object({ apiKeyId: id, channel: z.enum(["in_app", "email"]), active: z.boolean() });
export const apiContractSubscriptionListQuerySchema = z.object({ universityId: id.optional(), facultyId: id.optional() });
export const apiContractScopeQuerySchema = apiContractSubscriptionListQuerySchema.refine((v) => Boolean(v.universityId) !== Boolean(v.facultyId), { message: "Exactly one scope is required" });
