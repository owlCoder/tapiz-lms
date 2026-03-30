import { Response, Router, NextFunction } from "express";
import type { INotificationService } from "../Domain/services/INotificationService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class NotificationRouter {
  readonly router: Router;

  constructor(private readonly notificationService: INotificationService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, notificationService: svc } = this;

    r.get("/", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getAll(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/unread-count", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getUnreadCount(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ count: result.value });
      } catch (e) { next(e); }
    });

    r.post("/read-all", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.markAllRead(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Sve notifikacije označene kao pročitane" });
      } catch (e) { next(e); }
    });

    r.patch("/:id/read", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.markOneRead(parseInt(req.params.id as string), req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Notifikacija pročitana" });
      } catch (e) { next(e); }
    });
  }
}
