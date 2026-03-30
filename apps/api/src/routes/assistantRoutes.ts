import { Response, Router, NextFunction } from "express";
import type { IAssistantRepository } from "../Domain/repositories/IAssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class AssistantRouter {
  readonly router: Router;

  constructor(private readonly assistantRepo: IAssistantRepository) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, assistantRepo } = this;

    r.get("/", authenticate, authorize("assistant"), async (_req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await assistantRepo.findAll();
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });
  }
}
