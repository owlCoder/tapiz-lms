import { Hono } from "hono";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseQuery } from "../../middleware/validate";
import { auditQuerySchema } from "../../schemas/auditSchemas";

export function createAuditRouter(auditService: IAuditService): Hono {
  const r = new Hono();

  // super_admin sees all logs (optionally filtered by facultyId)
  r.get("/", authenticate, authorize("super_admin"), async (c) => {
    const query = parseQuery(c, auditQuerySchema);
    const result = await auditService.getAll(query);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // faculty_manager sees only their faculty's logs
  r.get("/my-faculty", authenticate, authorize("faculty_manager"), async (c) => {
    const user = c.get("user");
    if (!user.facultyId) return sendError(c, "Asistent nije vezan za fakultet", 403);
    const query = parseQuery(c, auditQuerySchema);
    const result = await auditService.getForFaculty(user.facultyId, query);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // assistant sees only their faculty's logs
  r.get("/faculty", authenticate, authorize("assistant"), async (c) => {
    const user = c.get("user");
    if (!user.facultyId) return sendError(c, "Asistent nije vezan za fakultet", 403);
    const query = parseQuery(c, auditQuerySchema);
    const result = await auditService.getForFaculty(user.facultyId, query);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // purge old entries (super_admin only, typically called by cron)
  r.delete("/purge", authenticate, authorize("super_admin"), async (c) => {
    const result = await auditService.purgeOld();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ deleted: result.value });
  });

  return r;
}
