import { Hono } from "hono";
import type { INotificationBaseService } from "../../Domain/services/notification/INotificationBaseService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, parsePageQuery } from "../middleware/params";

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

  return r;
}
