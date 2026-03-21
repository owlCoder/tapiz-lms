import { Response, Router, NextFunction } from "express";
import { AttendanceRepository } from "../Database/repositories/AttendanceRepository";
import { SessionRepository } from "../Database/repositories/SessionRepository";
import { StudentRepository } from "../Database/repositories/StudentRepository";
import { SubjectAssistantRepository } from "../Database/repositories/SubjectAssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { AttendanceService } from "../services/AttendanceService";

const router = Router();
const attendanceService = new AttendanceService(
  new AttendanceRepository(), new SessionRepository(), new StudentRepository(),
);
const subjectAssistantRepo = new SubjectAssistantRepository();

// POST /api/attendance/scan
router.post("/scan", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { sessionId, token } = req.body;
      if (!sessionId || !token) return sendError(res, "Neispravan QR kod", 400);
      const result = await attendanceService.scan(req.user!.sub, { sessionId: parseInt(sessionId), token });
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/attendance/my?subjectId=X
router.get("/my", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const result = await attendanceService.getMyAttendance(req.user!.sub, subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/attendance/all?subjectId=X
router.get("/all", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await attendanceService.getAllBySubject(subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/attendance/stats?subjectId=X
router.get("/stats", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await attendanceService.getStatsBySubject(subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/attendance/matrix?subjectId=X
router.get("/matrix", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await attendanceService.getMatrixBySubject(subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// POST /api/attendance/manual — Feature 3: manual add
router.post("/manual", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subjectId, studentId, sessionId } = req.body;
      if (!subjectId || !studentId || !sessionId) return sendError(res, "subjectId, studentId i sessionId su obavezni", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, parseInt(subjectId));
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await attendanceService.manualAdd(parseInt(subjectId), parseInt(studentId), parseInt(sessionId));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.status(201).json(result.value);
    } catch (e) { next(e); }
  },
);

// DELETE /api/attendance/:id?subjectId=X — Feature 3: manual delete
router.delete("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const accessResult = await subjectAssistantRepo.hasAccess(req.user!.sub, subjectId);
      if (!accessResult.ok || !accessResult.value) return sendError(res, "Nemate pristup ovom predmetu", 403);
      const result = await attendanceService.manualDelete(parseInt(req.params.id as string), subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Prisustvo obrisano" });
    } catch (e) { next(e); }
  },
);

export default router;
