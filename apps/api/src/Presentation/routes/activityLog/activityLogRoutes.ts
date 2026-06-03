import { Hono } from "hono";
import { z } from "zod";
import type { ActivityLogService } from "../../../Application/services/activityLog/ActivityLogService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseParams, parseQuery } from "../../middleware/validate";

const daysQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).optional().default(7),
});

const subjectIdParamSchema = z.object({
  subjectId: z.coerce.number().int().positive(),
});

export function createActivityLogRouter(service: ActivityLogService): Hono {
  const r = new Hono();

  r.get("/my", authenticate, authorize("assistant"), async (c) => {
    const { days } = parseQuery(c, daysQuerySchema);
    const result = await service.getByAssistant(c.get("user").sub, days);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/faculty", authenticate, authorize("faculty_manager"), async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "facultyId nije dostupan u tokenu", 400);
    const { days } = parseQuery(c, daysQuerySchema);
    const result = await service.getByFaculty(facultyId, days);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/subject/:subjectId", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { days } = parseQuery(c, daysQuerySchema);
    const result = await service.getBySubject(subjectId, days);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
