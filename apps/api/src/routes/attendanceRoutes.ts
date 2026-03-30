import { Response, Router, NextFunction } from "express";
import type { IAttendanceService } from "../Domain/services/IAttendanceService";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class AttendanceRouter {
  readonly router: Router;

  constructor(
    private readonly attendanceService: IAttendanceService,
    private readonly subjectAssistantRepo: ISubjectAssistantRepository,
  ) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, attendanceService: svc, subjectAssistantRepo: saRepo } = this;

    r.post("/scan", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { sessionId, token } = req.body;
        if (!sessionId || !token) return sendError(res, "Neispravan QR kod", 400);
        const result = await svc.scan(req.user!.sub, { sessionId: parseInt(sessionId), token });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/my", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const result = await svc.getMyAttendance(req.user!.sub, subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/all", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.getAllBySubject(subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/stats", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.getStatsBySubject(subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/matrix", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.getMatrixBySubject(subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/manual", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { subjectId, studentId, sessionId } = req.body;
        if (!subjectId || !studentId || !sessionId) return sendError(res, "subjectId, studentId i sessionId su obavezni", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, parseInt(subjectId));
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.manualAdd(parseInt(subjectId), parseInt(studentId), parseInt(sessionId));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.delete("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.query.subjectId as string);
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.manualDelete(parseInt(req.params.id as string), subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Prisustvo obrisano" });
      } catch (e) { next(e); }
    });
  }
}
