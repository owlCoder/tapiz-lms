import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  createFacultyBodySchema,
  entityIdParamSchema,
  updateFacultyBodySchema,
} from "../../schemas/institutionSchemas";

export function createAdminFacultyManagementRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.post("/faculties", async (c) => {
    const body = await parseBody(c, createFacultyBodySchema);
    const result = await svc.createFaculty({
      universityId: body.universityId,
      name: body.name,
      shortName: body.shortName,
      city: body.city ?? null,
      contactEmail: body.contactEmail ?? null,
      website: body.website ?? null,
      plan: body.plan ?? "starter",
      licenseActive: false,
      licenseExpiresAt: null,
      licenseUpdatedAt: null,
      isActive: true,
      logoUrl: null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: result.value.id,
      action: "faculty_created",
      entityType: "faculty",
      entityId: result.value.id,
    });
    return c.json(result.value, 201);
  });

  r.patch("/faculties/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateFacultyBodySchema);
    const result = await svc.updateFaculty(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/faculties/:id/license", async (c) => {
    void parseParams(c, entityIdParamSchema);
    return c.json({ message: "Ručno postavljanje plana je ukinuto. Koristite /api/admin/licenses." }, 410);
  });

  r.delete("/faculties/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteFaculty(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: id,
      action: "faculty_deleted",
      entityType: "faculty",
      entityId: id,
    });
    return c.json({ message: "Fakultet obrisan" });
  });

  return r;
}
