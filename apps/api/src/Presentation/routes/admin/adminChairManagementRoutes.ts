import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  createChairBodySchema,
  departmentIdParamSchema,
  entityIdParamSchema,
  updateChairBodySchema,
} from "../../schemas/institutionSchemas";

export function createAdminChairManagementRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/departments/:deptId/chairs", async (c) => {
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await svc.getChairsByDepartment(deptId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/chairs", async (c) => {
    const body = await parseBody(c, createChairBodySchema);
    const result = await svc.createChair({
      departmentId: body.departmentId,
      name: body.name,
      shortName: body.shortName ?? null,
      isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "chair_created",
      entityType: "chair",
      entityId: result.value.id,
    });
    return c.json(result.value, 201);
  });

  r.patch("/chairs/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateChairBodySchema);
    const result = await svc.updateChair(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/chairs/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteChair(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "chair_archived",
      entityType: "chair",
      entityId: id,
    });
    return c.json({ message: "Katedra obrisana" });
  });

  return r;
}
