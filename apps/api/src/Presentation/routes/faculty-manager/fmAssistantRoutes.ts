import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  createAssistantSchema, updateAssistantSchema, activateSchema,
  idParamSchema,
} from "../../schemas/faculty-manager/facultyManagerSchemas";

export function createFmAssistantRouter(fmService: IFacultyManagerService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/assistants", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const result = await fmService.getAssistants(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/assistants/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.getAssistantById(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/assistants", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const body = await parseBody(c, createAssistantSchema);
    const result = await fmService.createAssistant(facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId, action: "assistant_created", entityType: "assistant", entityId: result.value.id });
    return c.json(result.value, 201);
  });

  r.patch("/assistants/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateAssistantSchema);
    const result = await fmService.updateAssistant(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent ažuriran" });
  });

  r.patch("/assistants/:id/activate", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await fmService.activateAssistant(id, facultyId, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId, action: body.isActive ? "assistant_activated" : "assistant_deactivated", entityType: "assistant", entityId: id });
    return c.json({ message: "Status asistenta ažuriran" });
  });

  return r;
}
