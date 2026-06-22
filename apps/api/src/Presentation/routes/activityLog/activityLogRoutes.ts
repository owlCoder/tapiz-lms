import { Hono } from "hono";
import { z } from "zod";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseQuery } from "../../middleware/validate";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

const daysQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).optional().default(7),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(5),
});


export function createActivityLogRouter(service: IActivityLogService): Hono {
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
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { days, page, limit } = parseQuery(c, daysQuerySchema);
    const result = await service.getByFaculty(facultyId, days, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
