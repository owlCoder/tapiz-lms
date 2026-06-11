import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  createDepartmentBodySchema,
  entityIdParamSchema,
  facultyIdParamSchema,
  updateDepartmentBodySchema,
} from "../../schemas/institutionSchemas";

export function createAdminDepartmentManagementRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/faculties/:facId/departments", async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    const result = await svc.getDepartmentsByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/departments", async (c) => {
    const body = await parseBody(c, createDepartmentBodySchema);
    const result = await svc.createDepartment({
      facultyId: body.facultyId,
      name: body.name,
      shortName: body.shortName ?? null,
      isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: body.facultyId,
      action: "department_created",
      entityType: "department",
      entityId: result.value.id,
    });
    return c.json(result.value, 201);
  });

  r.patch("/departments/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateDepartmentBodySchema);
    const result = await svc.updateDepartment(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/departments/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteDepartment(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "department_archived",
      entityType: "department",
      entityId: id,
    });
    return c.json({ message: "Departman obrisan" });
  });

  return r;
}
