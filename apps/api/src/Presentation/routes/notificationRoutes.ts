import { Hono } from "hono";
import type { INotificationBaseService } from "../../Domain/services/notification/INotificationBaseService";
import { authenticate, authorize } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../middleware/validate";
import { notificationIdParamSchema, notificationListQuerySchema, sendNotificationBodySchema } from "../schemas/notificationSchemas";

export function createNotificationRouter(notificationService: INotificationBaseService): Hono {
  const r = new Hono();
  const svc = notificationService;

  // GET /api/notifications?page=1&limit=50
  r.get("/", authenticate, authorize("student"), async (c) => {
    const query = parseQuery(c, notificationListQuerySchema);
    const result = await svc.getAllPaged(c.get("user").sub, { page: query.page, limit: query.limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/unread-count", authenticate, authorize("student"), async (c) => {
    const result = await svc.getUnreadCount(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ count: result.value });
  });

  r.post("/read-all", authenticate, authorize("student"), async (c) => {
    const result = await svc.markAllRead(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Sve notifikacije označene kao pročitane" });
  });

  r.patch("/:id/read", authenticate, authorize("student"), async (c) => {
    const { id } = parseParams(c, notificationIdParamSchema);
    const result = await svc.markOneRead(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Notifikacija pročitana" });
  });

  // POST /api/notifications/send — assistant sends notification to subject (or single student)
  r.post("/send", authenticate, authorize("assistant"), requireFeature("notifications"), async (c) => {
    const body = await parseBody(c, sendNotificationBodySchema);
    const result = await svc.send(c.get("user").sub, {
      subjectId: body.subjectId,
      message: body.message,
      targetStudentId: body.targetStudentId,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value.sent });
  });

  return r;
}
