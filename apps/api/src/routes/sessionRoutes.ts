import { Response, Router, NextFunction } from "express";
import type { ISessionService } from "../Domain/services/ISessionService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class SessionRouter {
  readonly router: Router;

  constructor(private readonly sessionService: ISessionService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, sessionService: svc } = this;

    r.post("/generate", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { sessionNumber, subjectId } = req.body;
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const result = await svc.generateQR(req.user!.sub, parseInt(subjectId), parseInt(sessionNumber));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/active", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const result = await svc.getActiveBySubject(req.user!.sub, subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const result = await svc.getAllBySubject(req.user!.sub, subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });
  }
}
