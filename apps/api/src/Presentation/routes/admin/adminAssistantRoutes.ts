import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  activateSchema,
  idParamSchema,
  pagedEntityQuerySchema,
  updateInstitutionSchema,
} from "../../schemas/admin/adminSchemas";

export function createAdminAssistantRouter(adminService: IAdminService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.get("/assistants", async (c) => {
    const query = parseQuery(c, pagedEntityQuerySchema);
    const result = await adminService.getAllAssistantsPaged(
      { page: query.page, limit: query.limit },
      query.search,
      query.universityId,
      query.facultyId,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/assistants/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.getAssistantById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/assistants/:id/institution", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateInstitutionSchema);
    const result = await adminService.updateAssistantInstitution(id, {
      universityId: body.universityId ?? null,
      facultyId: body.facultyId ?? null,
      departmentId: body.departmentId ?? null,
      chairId: body.chairId ?? null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: body.facultyId ?? null,
      action: "assistant_institution_changed",
      entityType: "assistant",
      entityId: id,
    });
    return c.json({ message: "Institucionalna veza ažurirana" });
  });

  r.patch("/assistants/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.activateAssistant(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: body.isActive ? "assistant_activated" : "assistant_deactivated",
      entityType: "assistant",
      entityId: id,
    });
    return c.json({ message: "Status asistenta ažuriran" });
  });

  return r;
}
