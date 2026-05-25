import { Hono } from "hono";
import type { INotificationBaseService } from "@Domain/services/notification/INotificationBaseService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { requireFeature } from "@Presentation/middleware/planGuard";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam, parsePageQuery } from "@Presentation/middleware/params";

export function createNotificationRouter(notificationService: INotificationBaseService): Hono {
  const r = new Hono();
  const svc = notificationService;

  // GET /api/notifications?page=1&limit=50
  r.get("/", authenticate, authorize("student"), async (c) => {
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const result = await svc.getAllPaged(c.get("user").sub, query);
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
    const result = await svc.markOneRead(intParam(c.req.param("id")), c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Notifikacija pročitana" });
  });

  // POST /api/notifications/send — assistant sends notification to subject (or single student)
  r.post("/send", authenticate, authorize("assistant"), requireFeature("notifications"), async (c) => {
    const body = await c.req.json<{ subjectId: number; message: string; targetStudentId?: number }>();
    if (!body.subjectId || !body.message?.trim()) {
      return sendError(c, "subjectId i message su obavezni", 400);
    }
    const result = await svc.send(c.get("user").sub, {
      subjectId: body.subjectId,
      message: body.message.trim(),
      targetStudentId: body.targetStudentId,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value.sent });
  });

  return r;
}
