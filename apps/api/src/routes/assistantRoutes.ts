import { Response, Router, NextFunction } from "express";
import { AssistantRepository } from "../Database/repositories/AssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

const router = Router();
const assistantRepo = new AssistantRepository();

// GET /api/assistants — list all active assistants (for co-assistant lookup)
// Only other assistants can query this
router.get("/", authenticate, authorize("assistant"),
  async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await assistantRepo.findAll();
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

export default router;
