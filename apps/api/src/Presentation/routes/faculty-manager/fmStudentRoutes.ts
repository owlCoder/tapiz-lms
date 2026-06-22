import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  activateSchema, idParamSchema,
} from "../../schemas/faculty-manager/facultyManagerSchemas";

export function createFmStudentRouter(fmService: IFacultyManagerService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/students", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await fmService.getStudents(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/students/pending", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await fmService.getPendingStudents(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/students/:id", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.getStudentById(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/students/:id/activate", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await fmService.activateStudent(id, facultyId, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, { facultyId, action: body.isActive ? "student_activated" : "student_deactivated", entityType: "student", entityId: id });
    return c.json({ message: "Status studenta ažuriran" });
  });

  r.patch("/students/:id/approve", async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.approveStudent(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, { facultyId, action: "student_approved", entityType: "student", entityId: id });
    return c.json({ message: "Nalog studenta je odobren" });
  });

  return r;
}
