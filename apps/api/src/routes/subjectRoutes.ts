import { Response, Router, NextFunction } from "express";
import { SubjectRepository } from "../Database/repositories/SubjectRepository";
import { AssistantRepository } from "../Database/repositories/AssistantRepository";
import { StudentRepository } from "../Database/repositories/StudentRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { SubjectService } from "../services";

const router = Router();

const subjectService = new SubjectService(
  new SubjectRepository(),
  new AssistantRepository(),
);

// GET /api/subjects - all active subjects (student view — enrolled check done on client)
router.get(
  "/",
  authenticate,
  async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getAll();
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/my — subjects the assistant owns
router.get(
  "/my",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getByAssistant(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/enrolled — subjects student is enrolled in
router.get(
  "/enrolled",
  authenticate,
  authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getStudentSubjects(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/subjects — create subject
router.post(
  "/",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name, code } = req.body;
      if (!name || !code) return sendError(res, "Naziv i šifra su obavezni", 400);
      const result = await subjectService.create(req.user!.sub, { name, code });
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.status(201).json(result.value);
    } catch (e) { next(e); }
  },
);

// PATCH /api/subjects/:id — update subject
router.patch(
  "/:id",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.update(req.user!.sub, parseInt(req.params.id as string), req.body);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// DELETE /api/subjects/:id — deactivate subject
router.delete(
  "/:id",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.deactivate(req.user!.sub, parseInt(req.params.id as string));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Predmet deaktiviran" });
    } catch (e) { next(e); }
  },
);

// GET /api/subjects/:id/students — students enrolled in subject
router.get(
  "/:id/students",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.getSubjectStudents(parseInt(req.params.id as string));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/subjects/:id/enroll — enroll student
router.post(
  "/:id/enroll",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { studentId } = req.body;
      if (!studentId) return sendError(res, "studentId je obavezan", 400);
      const result = await subjectService.enrollStudent(req.user!.sub, parseInt(req.params.id as string), parseInt(studentId));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Student upisan na predmet" });
    } catch (e) { next(e); }
  },
);

// DELETE /api/subjects/:id/enroll/:studentId — unenroll student
router.delete(
  "/:id/enroll/:studentId",
  authenticate,
  authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await subjectService.unenrollStudent(
        req.user!.sub, parseInt(req.params.id as string), parseInt(req.params.studentId as string),
      );
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Student otpisan sa predmeta" });
    } catch (e) { next(e); }
  },
);

export default router;
