import { Response, Router, NextFunction } from "express";
import type { ISubjectService } from "../Domain/services/ISubjectService";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import type { ISubjectRepository } from "../Domain/repositories/ISubjectRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class SubjectRouter {
  readonly router: Router;

  constructor(
    private readonly subjectService: ISubjectService,
    private readonly subjectAssistantRepo: ISubjectAssistantRepository,
    private readonly subjectRepo: ISubjectRepository,
  ) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, subjectService: svc, subjectAssistantRepo: saRepo, subjectRepo } = this;

    r.get("/", authenticate, async (_req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getAll();
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/my", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await saRepo.findSubjectsByAssistant(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/enrolled", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getStudentSubjects(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { name, code, absenceThreshold } = req.body;
        if (!name || !code) return sendError(res, "Naziv i šifra su obavezni", 400);
        const result = await svc.create(req.user!.sub, { name, code, absenceThreshold });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        await saRepo.assign(result.value.id, req.user!.sub).catch(() => {});
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.patch("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.update(req.user!.sub, subjectId, req.body);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.delete("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.deactivate(req.user!.sub, parseInt(req.params.id as string));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Predmet deaktiviran" });
      } catch (e) { next(e); }
    });

    r.get("/:id/students", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.getSubjectStudents(subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/:id/enroll", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const { studentId } = req.body;
        if (!studentId) return sendError(res, "studentId je obavezan", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.enrollStudent(req.user!.sub, subjectId, parseInt(studentId));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Student upisan na predmet" });
      } catch (e) { next(e); }
    });

    r.post("/:id/enroll-bulk", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const { studentIds } = req.body;
        if (!Array.isArray(studentIds) || studentIds.length === 0) return sendError(res, "studentIds mora biti neprazan niz", 400);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const results = await Promise.allSettled(
          studentIds.map((id: number) => svc.enrollStudent(req.user!.sub, subjectId, id))
        );
        const enrolled = results.filter(r => r.status === "fulfilled" && (r as PromiseFulfilledResult<any>).value.ok).length;
        const failed = results.length - enrolled;
        res.json({ message: `Upisano ${enrolled} studenata${failed > 0 ? `, ${failed} neuspešno` : ""}`, enrolled, failed });
      } catch (e) { next(e); }
    });

    r.delete("/:id/enroll/:studentId", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await svc.unenrollStudent(req.user!.sub, subjectId, parseInt(req.params.studentId as string));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Student otpisan sa predmeta" });
      } catch (e) { next(e); }
    });

    r.get("/:id/assistants", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const accessResult = await saRepo.hasAccess(req.user!.sub, subjectId);
        if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
        const result = await saRepo.findBySubject(subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/:id/assistants", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const { assistantId } = req.body;
        if (!assistantId) return sendError(res, "assistantId je obavezan", 400);
        const subjectResult = await subjectRepo.findById(subjectId);
        if (!subjectResult.ok || !subjectResult.value) return sendError(res, "Predmet nije pronađen", 404);
        if (subjectResult.value.assistant.id !== req.user!.sub) return sendError(res, "Samo vlasnik predmeta može dodavati asistente", 403);
        const result = await saRepo.assign(subjectId, parseInt(assistantId));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json({ message: "Asistent dodat na predmet" });
      } catch (e) { next(e); }
    });

    r.delete("/:id/assistants/:assistantId", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(req.params.id as string);
        const targetAssistantId = parseInt(req.params.assistantId as string);
        const subjectResult = await subjectRepo.findById(subjectId);
        if (!subjectResult.ok || !subjectResult.value) return sendError(res, "Predmet nije pronađen", 404);
        if (subjectResult.value.assistant.id !== req.user!.sub) return sendError(res, "Samo vlasnik predmeta može uklanjati asistente", 403);
        if (targetAssistantId === req.user!.sub) return sendError(res, "Ne možete ukloniti sebe kao vlasnika", 400);
        const result = await saRepo.unassign(subjectId, targetAssistantId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: "Asistent uklonjen sa predmeta" });
      } catch (e) { next(e); }
    });
  }
}
