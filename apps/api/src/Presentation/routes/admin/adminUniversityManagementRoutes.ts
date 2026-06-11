import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import {
  createUniversityBodySchema,
  entityIdParamSchema,
  updateUniversityBodySchema,
} from "../../schemas/institutionSchemas";

export function createAdminUniversityManagementRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.post("/universities", async (c) => {
    const body = await parseBody(c, createUniversityBodySchema);
    const result = await svc.createUniversity({
      name: body.name,
      shortName: body.shortName,
      city: body.city ?? null,
      country: body.country ?? "Serbia",
      contactEmail: body.contactEmail ?? null,
      website: body.website ?? null,
      plan: body.plan ?? "starter",
      licenseActive: false,
      licenseExpiresAt: null,
      licenseUpdatedAt: null,
      isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "university_created",
      entityType: "university",
      entityId: result.value.id,
    });
    return c.json(result.value, 201);
  });

  r.patch("/universities/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateUniversityBodySchema);
    const result = await svc.updateUniversity(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/universities/:id/license", async (c) => {
    void parseParams(c, entityIdParamSchema);
    return c.json({ message: "Ručno postavljanje plana je ukinuto. Koristite /api/admin/licenses." }, 410);
  });

  r.delete("/universities/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    await logRouteAudit(c, auditService, {
      facultyId: null,
      action: "university_deleted",
      entityType: "university",
      entityId: id,
    });
    return c.json({ message: "Univerzitet obrisan" });
  });

  return r;
}
