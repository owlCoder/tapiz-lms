import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  createDepartmentSchema, updateDepartmentSchema,
  createChairSchema, updateChairSchema,
  assignAssistantSchema, unassignAssistantSchema,
  idParamSchema, departmentIdParamSchema,
} from "../../schemas/faculty-manager/facultyManagerSchemas";

export function createFmDepartmentRouter(fmService: IFacultyManagerService, auditService?: IAuditService): Hono {
  const r = new Hono();

  // ── Departments ─────────────────────────────────────────────────────────────

  r.get("/departments", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await fmService.getDepartments(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/departments", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const body = await parseBody(c, createDepartmentSchema);
    const result = await fmService.createDepartment(facultyId, body.name, body.shortName);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, { facultyId, action: "department_created", entityType: "department", entityId: result.value.id });
    return c.json(result.value, 201);
  });

  r.patch("/departments/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateDepartmentSchema);
    const result = await fmService.updateDepartment(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/departments/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.deleteDepartment(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Departman obrisan" });
  });

  // ── Chairs ──────────────────────────────────────────────────────────────────

  r.get("/departments/:deptId/chairs", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await fmService.getChairs(deptId, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/chairs", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const body = await parseBody(c, createChairSchema);
    const result = await fmService.createChair(body.departmentId, facultyId, body.name, body.shortName);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/chairs/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateChairSchema);
    const result = await fmService.updateChair(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/chairs/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.deleteChair(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Katedra obrisana" });
  });

  // ── Chair assistant assignment ───────────────────────────────────────────────

  r.post("/chairs/:id/assign-assistant", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id: chairId } = parseParams(c, idParamSchema);
    const body = await parseBody(c, assignAssistantSchema);
    const result = await fmService.assignAssistantToChair(body.assistantId, facultyId, chairId, body.departmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent dodeljen katedri" });
  });

  r.post("/chairs/:id/unassign-assistant", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const body = await parseBody(c, unassignAssistantSchema);
    const result = await fmService.assignAssistantToChair(body.assistantId, facultyId, null, null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent uklonjen sa katedre" });
  });

  return r;
}
