import { Hono } from "hono";
import type { IAssistantRepository } from "../../Domain/repositories/assistant/IAssistantRepository";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";

export function createAssistantRouter(assistantRepo: IAssistantRepository): Hono {
  const r = new Hono();

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await assistantRepo.findAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
