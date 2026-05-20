// src/Presentation/routes/assistantRoutes.ts
import { Hono } from "hono";
import type { IAssistantService } from "../../Domain/services/assistant/IAssistantService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";

export function createAssistantRouter(assistantService: IAssistantService): Hono {
  const r = new Hono();

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await assistantService.getAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/me/institution", authenticate, authorize("assistant"), async (c) => {
    const body = await c.req.json();
    const data = {
      universityId: body.universityId ?? null,
      facultyId: body.facultyId ?? null,
      departmentId: body.departmentId ?? null,
      chairId: body.chairId ?? null,
    };
    const result = await assistantService.updateInstitution(c.get("user").sub, data);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Institucionalna veza ažurirana" });
  });

  return r;
}
