import { z } from "zod";
import { auditActions } from "../../../Domain/models/AuditLog";

const auditActionSchema = z.enum(auditActions);

/** Mirrors `Domain/dto/audit/AuditDto.ts`'s `AuditLogDto` (wire shape: `Date` fields serialize to ISO strings). */
export const auditLogEntrySchema = z.object({
  id: z.number().int(),
  actorId: z.number().int(),
  actorRole: z.string(),
  facultyId: z.number().int().nullable(),
  action: auditActionSchema,
  entityType: z.string().nullable(),
  entityId: z.number().int().nullable(),
  meta: z.string().nullable(),
  createdAt: z.string(),
});

/** Mirrors the `PageResult<AuditLogDto>` shape returned by `getAll`/`getForFaculty`. */
export const auditPageSchema = z.object({
  data: z.array(auditLogEntrySchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});
