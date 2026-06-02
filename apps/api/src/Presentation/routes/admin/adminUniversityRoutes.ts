import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  createUniversitySchema, updateUniversitySchema,
  uploadFacultyLogoSchema,
  idParamSchema, facultiesByUniversityQuerySchema,
} from "../../schemas/admin/adminSchemas";

export function createAdminUniversityRouter(institutionService: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();
  const svc = institutionService;

  r.get("/universities", async (c) => {
    const result = await svc.getAllUniversities();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.getUniversityById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/universities", async (c) => {
    const body = await parseBody(c, createUniversitySchema);
    const result = await svc.createUniversity({
      name: body.name, shortName: body.shortName, city: body.city ?? null,
      country: null, contactEmail: null, website: null, plan: "starter",
      licenseActive: null, licenseExpiresAt: null, licenseUpdatedAt: null, isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "university_created", entityType: "university", entityId: result.value.id });
    return c.json(result.value, 201);
  });

  r.patch("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateUniversitySchema);
    const result = await svc.updateUniversity(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "university_deleted", entityType: "university", entityId: id });
    return c.json({ message: "Univerzitet obrisan" });
  });

  r.get("/faculties", async (c) => {
    const { universityId } = parseQuery(c, facultiesByUniversityQuerySchema);
    const result = await svc.getFacultiesByUniversity(universityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, uploadFacultyLogoSchema);
    const result = await svc.uploadFacultyLogo(id, body.logoBase64);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.deleteFacultyLogo(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
