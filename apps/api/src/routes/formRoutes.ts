import { Request, Response, Router, NextFunction } from "express";
import type { IFormService } from "../Domain/services/IFormService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class FormRouter {
  readonly router: Router;

  constructor(private readonly formService: IFormService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, formService: svc } = this;

    r.get("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.listByAssistant(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { title, description, questions } = req.body;
        if (!title) return sendError(res, "Naslov je obavezan", 400);
        const result = await svc.create(req.user!.sub, { title, description, questions });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getById(parseInt(req.params.id as string), req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.put("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { title, description, questions, isActive } = req.body;
        const result = await svc.update(parseInt(req.params.id as string), req.user!.sub, { title, description, questions, isActive });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Forma ažurirana" });
      } catch (e) { next(e); }
    });

    r.delete("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.delete(parseInt(req.params.id as string), req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Forma obrisana" });
      } catch (e) { next(e); }
    });

    r.get("/:id/responses", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getResponses(parseInt(req.params.id as string), req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/public/:token", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getPublicForm(req.params.token as string);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/public/:token/submit", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { answers } = req.body;
        if (!answers || typeof answers !== "object") return sendError(res, "Odgovori su obavezni", 400);
        const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
          ?? req.socket.remoteAddress ?? null;
        const result = await svc.submitResponse(req.params.token as string, answers, ip);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json({ message: "Odgovor je sačuvan" });
      } catch (e) { next(e); }
    });

    // Javni endpoint – preuzimanje forme po slugu
    r.get("/public/:slug", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getPublicFormBySlug(req.params.slug as string);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });
  }
}
