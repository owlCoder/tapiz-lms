import { Response, Router, NextFunction } from "express";
import type { IStudentService } from "../Domain/services/IStudentService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class StudentRouter {
  readonly router: Router;

  constructor(private readonly studentService: IStudentService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, studentService: svc } = this;

    r.get("/", authenticate, authorize("assistant"), async (_req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getAllStudents();
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/me", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getProfile(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.put("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.updateStudent(Number(req.params.id), req.body);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });
  }
}
