import { Response, Router, NextFunction } from "express";
import { StudentRepository } from "../Database/repositories/StudentRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { StudentService } from "../services/StudentService";

const router = Router();
const studentService = new StudentService(new StudentRepository());

router.get("/", authenticate, authorize("assistant"),
  async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await studentService.getAllStudents();
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

router.get("/me", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await studentService.getProfile(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

router.put("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      const result = await studentService.updateStudent(id, req.body);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

export default router;
