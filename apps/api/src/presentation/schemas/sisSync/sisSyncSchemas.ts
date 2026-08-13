import { z } from "zod";

const id = z.coerce.number().int().positive();
const faculty = z.object({ facultyId: id.optional() });
const mapping = z.record(z.string().min(1).max(80), z.string().min(1).max(120));
const credentials = z.record(z.string().min(1).max(40), z.string().max(2000));
export const sisConnectorParamsSchema = z.object({ id });
export const sisRunParamsSchema = z.object({ id, runId: id });
export const sisConflictParamsSchema = z.object({ id, conflictId: id });
export const sisConnectorQuerySchema = faculty;
export const sisRunQuerySchema = faculty.extend({ limit: z.coerce.number().int().min(1).max(100).default(50) });
export const sisConflictQuerySchema = faculty.extend({ status: z.enum(["open", "resolved", "ignored"]).optional() });
export const sisConnectorCreateSchema = z.object({ facultyId: id.optional(), name: z.string().trim().min(1).max(120), provider: z.enum(["csv", "generic_rest"]), baseUrl: z.string().url().max(2000).nullable().optional(), endpointPath: z.string().trim().startsWith("/").max(200).default("/students"), fieldMapping: mapping.default({}), schedule: z.string().trim().max(80).nullable().optional(), credentials: credentials.nullable().optional() });
export const sisConnectorPatchSchema = sisConnectorCreateSchema.omit({ facultyId: true }).partial().extend({ isActive: z.boolean().optional() });
export const sisSyncRequestSchema = z.object({ csv: z.string().max(5_000_000).optional(), since: z.string().datetime({ offset: true }).nullable().optional() });
export const sisMappingBodySchema = z.object({ entityType: z.enum(["student", "subject"]), externalId: z.string().trim().min(1).max(255), localId: id });
export const sisConflictResolveSchema = z.object({ status: z.enum(["resolved", "ignored"]) });
