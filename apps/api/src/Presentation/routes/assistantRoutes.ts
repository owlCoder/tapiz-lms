// src/Presentation/routes/assistantRoutes.ts
import { Hono } from "hono";
import type { IAssistantService } from "../../Domain/services/facades/IAssistantService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";

export function createAssistantRouter(assistantService: IAssistantService): Hono {
  const r = new Hono();

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await assistantService.getAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
