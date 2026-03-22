import { Response, Router, NextFunction } from "express";
import { SessionRepository } from "../Database/repositories/SessionRepository";
import { SubjectRepository } from "../Database/repositories/SubjectRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { SessionService } from "../services/SessionService";

const router = Router();
const sessionService = new SessionService(new SessionRepository(), new SubjectRepository());

// POST /api/sessions/generate
router.post("/generate", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { sessionNumber, subjectId } = req.body;
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const result = await sessionService.generateQR(req.user!.sub, parseInt(subjectId), parseInt(sessionNumber));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/sessions/active?subjectId=X
router.get("/active", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const result = await sessionService.getActiveBySubject(req.user!.sub, subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

// GET /api/sessions?subjectId=X
router.get("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(req.query.subjectId as string);
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const result = await sessionService.getAllBySubject(req.user!.sub, subjectId);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

export default router;
