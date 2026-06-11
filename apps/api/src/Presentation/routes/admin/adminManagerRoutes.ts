import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  activateSchema,
  createFacultyManagerSchema,
  facultyIdParamSchema,
  idParamSchema,
  updateFacultyManagerSchema,
} from "../../schemas/admin/adminSchemas";

export function createAdminManagerRouter(adminService: IAdminService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/faculty-managers", async (c) => {
    const result = await adminService.getAllFacultyManagers();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/faculties/:facId/managers", async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    const result = await adminService.getFacultyManagersByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/faculty-managers", async (c) => {
    const body = await parseBody(c, createFacultyManagerSchema);
    const result = await adminService.createFacultyManager(body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { passwordHash: _, ...safe } = result.value;
    await logRouteAudit(c, auditService, {
      facultyId: body.facultyId ?? null,
      action: "manager_created",
      entityType: "faculty_manager",
      entityId: safe.id,
    });
    return c.json(safe, 201);
  });

  r.patch("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateFacultyManagerSchema);
    const result = await adminService.updateFacultyManager(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer ažuriran" });
  });

  r.patch("/faculty-managers/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.updateFacultyManager(id, { isActive: body.isActive });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status menadžera ažuriran" });
  });

  r.post("/faculty-managers/:id/reset-password", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.resetFacultyManagerPassword(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je resetovana", temporaryPassword: result.value.temporaryPassword });
  });

  r.delete("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.deleteFacultyManager(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "manager_deleted",
      entityType: "faculty_manager",
      entityId: id,
    });
    return c.json({ message: "Menadžer obrisan" });
  });

  return r;
}
