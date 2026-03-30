import { Response, Router, NextFunction } from "express";
import type { IReportService } from "../Domain/services/IReportService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class ReportRouter {
  readonly router: Router;

  constructor(private readonly reportService: IReportService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, reportService: svc } = this;

    r.get("/weekly", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.buildReport(req.user!.sub, 7);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ period: "weekly", reports: result.value });
      } catch (e) { next(e); }
    });

    r.get("/monthly", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.buildReport(req.user!.sub, 30);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ period: "monthly", reports: result.value });
      } catch (e) { next(e); }
    });
  }
}
