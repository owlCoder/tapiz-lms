import { z } from "zod";
import { apiChangeTypeSchema, apiContractStatusSchema } from "../../schemas/apiContract/apiContractSchemas";

export const apiContractChangeSchema = z.object({
  id: z.number().int(), versionId: z.number().int(), path: z.string(), field: z.string().nullable(), changeType: apiChangeTypeSchema,
  breaking: z.boolean(), summary: z.string(), migrationNotes: z.string().nullable(), createdAt: z.string(),
});
export const apiContractVersionSchema = z.object({
  id: z.number().int(), slug: z.string(), version: z.string(), status: apiContractStatusSchema, releaseAt: z.string(),
  deprecationAt: z.string().nullable(), sunsetAt: z.string().nullable(), migrationUrl: z.string().nullable(), notes: z.string().nullable(),
  createdAt: z.string(), updatedAt: z.string(),
});
export const apiContractVersionListSchema = z.array(apiContractVersionSchema);
export const apiContractVersionDetailSchema = apiContractVersionSchema.extend({ changes: z.array(apiContractChangeSchema) });
export const apiContractChangelogSchema = z.array(apiContractVersionDetailSchema);
export const apiChangeSubscriptionSchema = z.object({
  id: z.number().int(), apiKeyId: z.number().int(), apiKeyName: z.string(), keyPrefix: z.string(), channel: z.enum(["in_app", "email"]), active: z.boolean(), createdAt: z.string(), updatedAt: z.string(),
});
export const apiChangeSubscriptionListSchema = z.array(apiChangeSubscriptionSchema);
