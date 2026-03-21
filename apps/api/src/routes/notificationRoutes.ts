import { Response, Router, NextFunction } from "express";
import { NotificationRepository } from "../Database/repositories/NotificationRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

const router = Router();
const notificationRepo = new NotificationRepository();

// GET /api/notifications — student's unread notifications
router.get("/", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await notificationRepo.findAllByStudent(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/notifications/unread-count
router.get("/unread-count", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await notificationRepo.findUnreadByStudent(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ count: result.value.length });
    } catch (e) { next(e); }
  },
);

// POST /api/notifications/read-all
router.post("/read-all", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await notificationRepo.markAllRead(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Sve notifikacije označene kao pročitane" });
    } catch (e) { next(e); }
  },
);

// PATCH /api/notifications/:id/read
router.patch("/:id/read", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await notificationRepo.markOneRead(parseInt(req.params.id as string), req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Notifikacija pročitana" });
    } catch (e) { next(e); }
  },
);

export default router;
