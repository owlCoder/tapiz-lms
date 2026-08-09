import { z } from "zod";
const id = z.coerce.number().int().positive();
export const dataQualityScopeSchema = z.object({ universityId: id.optional(), facultyId: id.optional() }).refine((v) => Boolean(v.universityId) !== Boolean(v.facultyId), { message: "Exactly one scope is required" });
export const dataQualityRunQuerySchema = dataQualityScopeSchema.extend({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(50) });
export const dataQualityExceptionQuerySchema = dataQualityScopeSchema.extend({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(50), status: z.enum(["open", "acknowledged", "resolved", "ignored", "stale"]).optional(), severity: z.enum(["low", "medium", "high", "critical"]).optional(), checkCode: z.string().max(80).optional(), entityType: z.string().max(50).optional() });
export const dataQualityExceptionIdParamSchema = z.object({ id });
export const dataQualityExceptionPatchSchema = z.object({ status: z.enum(["acknowledged", "resolved", "ignored"]).optional(), assigneeId: id.nullable().optional(), resolutionNote: z.string().max(5000).nullable().optional() }).refine((value) => value.status !== undefined || value.assigneeId !== undefined || value.resolutionNote !== undefined, { message: "At least one exception field is required" });
export const dataQualityRunStartSchema = dataQualityScopeSchema;
