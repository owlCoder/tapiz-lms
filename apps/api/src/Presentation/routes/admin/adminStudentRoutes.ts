import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  activateSchema,
  idParamSchema,
  studentPagedQuerySchema,
  updateStudentFacultySchema,
} from "../../schemas/admin/adminSchemas";

export function createAdminStudentRouter(adminService: IAdminService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/students", async (c) => {
    const query = parseQuery(c, studentPagedQuerySchema);
    const result = await adminService.getAllStudentsPaged(
      { page: query.page, limit: query.limit },
      query.search,
      query.universityId,
      query.facultyId,
      query.smer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/students/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.activateStudent(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: body.isActive ? "student_activated" : "student_deactivated",
      entityType: "student",
      entityId: id,
    });
    return c.json({ message: "Status studenta ažuriran" });
  });

  r.patch("/students/:id/faculty", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateStudentFacultySchema);
    const result = await adminService.updateStudentFaculty(id, body.universityId ?? null, body.facultyId ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: body.facultyId ?? null,
      action: "student_faculty_changed",
      entityType: "student",
      entityId: id,
    });
    return c.json({ message: "Fakultet studenta promenjen. Prethodni podaci su obrisani." });
  });

  return r;
}
