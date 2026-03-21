import { Response, Router, NextFunction } from "express";
import { SubjectRepository } from "../Database/repositories/SubjectRepository";
import { AssistantRepository } from "../Database/repositories/AssistantRepository";
import { SubjectAssistantRepository } from "../Database/repositories/SubjectAssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { SubjectService } from "../services/SubjectService";

const router = Router();

const subjectService = new SubjectService(
  new SubjectRepository(),
  new AssistantRepository(),
);
const subjectAssistantRepo = new SubjectAssistantRepository();

// GET /api/subjects
router.get("/", authenticate,
  async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getAll();
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/my — all subjects accessible by the assistant (owned + co-assigned)
router.get("/my", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectAssistantRepo.findSubjectsByAssistant(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/enrolled
router.get("/enrolled", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getStudentSubjects(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/subjects
router.post("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name, code, absenceThreshold } = req.body;
      if (!name || !code) return sendError(res, "Naziv i šifra su obavezni", 400);
      const result = await subjectService.create(req.user!.sub, { name, code, absenceThreshold });
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      // Auto-add creator to subject_assistants for consistency
      await subjectAssistantRepo.assign(result.value.id, req.user!.sub).catch(() => {});
      res.status(201).json(result.value);
    } catch (e) { next(e); }
  },
);

// PATCH /api/subjects/:id
router.patch("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await subjectService.update(req.user!.sub, subjectId, req.body);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// DELETE /api/subjects/:id
router.delete("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.deactivate(req.user!.sub, parseInt(req.params.id as string));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Predmet deaktiviran" });
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/:id/students
router.get("/:id/students", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await subjectService.getSubjectStudents(subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/subjects/:id/enroll
router.post("/:id/enroll", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const { studentId } = req.body;
      if (!studentId) return sendError(res, "studentId je obavezan", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await subjectService.enrollStudent(req.user!.sub, subjectId, parseInt(studentId));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Student upisan na predmet" });
    } catch (e) { next(e); }
  },
);

// DELETE /api/subjects/:id/enroll/:studentId
router.delete("/:id/enroll/:studentId", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await subjectService.unenrollStudent(
        req.user!.sub, subjectId, parseInt(req.params.studentId as string),
      );
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Student otpisan sa predmeta" });
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/:id/assistants — Feature 4: list assistants
router.get("/:id/assistants", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await subjectAssistantRepo.findBySubject(subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/subjects/:id/assistants — Feature 4: add co-assistant (owner only)
router.post("/:id/assistants", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const { assistantId } = req.body;
      if (!assistantId) return sendError(res, "assistantId je obavezan", 400);
      // Only owner can add co-assistants
      const ownerCheck = await subjectService.update(req.user!.sub, subjectId, {});
      // We use hasAccess but need owner-level: do a simple owner check via SubjectService
      // The update method already checks ownership, so we'll use a dedicated check:
      const subjectRepo = new SubjectRepository();
      const subjectResult = await subjectRepo.findById(subjectId);
      if (!subjectResult.ok || !subjectResult.value) return sendError(res, "Predmet nije pronađen", 404);
      if (subjectResult.value.assistant.id !== req.user!.sub) {
        return sendError(res, "Samo vlasnik predmeta može dodavati asistente", 403);
      }
      const result = await subjectAssistantRepo.assign(subjectId, parseInt(assistantId));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.status(201).json({ message: "Asistent dodat na predmet" });
    } catch (e) { next(e); }
  },
);

// DELETE /api/subjects/:id/assistants/:assistantId — Feature 4: remove co-assistant (owner only)
router.delete("/:id/assistants/:assistantId", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.params.id as string);
      const targetAssistantId = parseInt(req.params.assistantId as string);
      const subjectRepo = new SubjectRepository();
      const subjectResult = await subjectRepo.findById(subjectId);
      if (!subjectResult.ok || !subjectResult.value) return sendError(res, "Predmet nije pronađen", 404);
      if (subjectResult.value.assistant.id !== req.user!.sub) {
        return sendError(res, "Samo vlasnik predmeta može uklanjati asistente", 403);
      }
      if (targetAssistantId === req.user!.sub) {
        return sendError(res, "Ne možete ukloniti sebe kao vlasnika", 400);
      }
      const result = await subjectAssistantRepo.unassign(subjectId, targetAssistantId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Asistent uklonjen sa predmeta" });
    } catch (e) { next(e); }
  },
);

export default router;
