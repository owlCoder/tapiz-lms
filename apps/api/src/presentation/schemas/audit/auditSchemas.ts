import { z } from "zod";
import { auditActions } from "../../../Domain/models/AuditLog";

export const auditQuerySchema = z.object({
  page:         z.coerce.number().int().min(1).default(1),
  limit:        z.coerce.number().int().min(1).max(100).default(50),
  action:       z.enum(auditActions).optional(),
  universityId: z.coerce.number().int().positive().optional(),
  facultyId:    z.coerce.number().int().positive().optional(),
});
