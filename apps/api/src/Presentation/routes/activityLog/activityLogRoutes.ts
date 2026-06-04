import { Hono } from "hono";
import { z } from "zod";
import type { ActivityLogService } from "../../../Application/services/activityLog/ActivityLogService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseQuery } from "../../middleware/validate";

const daysQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).optional().default(7),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(5),
});


export function createActivityLogRouter(service: ActivityLogService): Hono {
  const r = new Hono();

  r.get("/my", authenticate, authorize("assistant"), async (c) => {
    const { days, page, limit } = parseQuery(c, daysQuerySchema);
    const result = await service.getByAssistant(c.get("user").sub, days, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/faculty", authenticate, authorize("faculty_manager"), async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "facultyId nije dostupan u tokenu", 400);
    const { days, page, limit } = parseQuery(c, daysQuerySchema);
    const result = await service.getByFaculty(facultyId, days, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
