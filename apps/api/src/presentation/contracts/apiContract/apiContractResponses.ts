import { z } from "zod";

const apiContractStatusSchema = z.enum(["current", "deprecated", "sunset"]);
const apiChangeTypeSchema = z.enum(["added", "changed", "removed", "deprecated"]);

const apiContractChangeSchema = z.object({
  id: z.number().int(), versionId: z.number().int(), path: z.string(), field: z.string().nullable(), changeType: apiChangeTypeSchema,
  breaking: z.boolean(), summary: z.string(), migrationNotes: z.string().nullable(), createdAt: z.string(),
});
const apiContractVersionDetailSchema = z.object({
  id: z.number().int(), slug: z.string(), version: z.string(), status: apiContractStatusSchema, releaseAt: z.string(),
  deprecationAt: z.string().nullable(), sunsetAt: z.string().nullable(), migrationUrl: z.string().nullable(), notes: z.string().nullable(),
  createdAt: z.string(), updatedAt: z.string(),
  changes: z.array(apiContractChangeSchema),
});
export const apiContractChangelogSchema = z.array(apiContractVersionDetailSchema);
