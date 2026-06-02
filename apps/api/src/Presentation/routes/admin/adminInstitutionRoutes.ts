import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  createChairBodySchema,
  createDepartmentBodySchema,
  createFacultyBodySchema,
  createUniversityBodySchema,
  departmentIdParamSchema,
  entityIdParamSchema,
  facultyIdParamSchema,
  setFacultyLicenseBodySchema,
  setUniversityLicenseBodySchema,
  updateChairBodySchema,
  updateDepartmentBodySchema,
  updateFacultyBodySchema,
  updateUniversityBodySchema,
} from "../../schemas/institutionSchemas";

export function createAdminInstitutionRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.use("/*", authenticate, authorize("super_admin"));

  // ── Universities ────────────────────────────────────────────────────────────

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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "university_created", entityType: "university", entityId: result.value.id });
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
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, setUniversityLicenseBodySchema);
    const result = await svc.setUniversityLicense(
      id,
      body.plan,
      body.licenseActive,
      body.licenseExpiresAt ? new Date(body.licenseExpiresAt) : null,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/universities/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "university_deleted", entityType: "university", entityId: id });
    return c.json({ message: "Univerzitet obrisan" });
  });

  // ── Faculties ───────────────────────────────────────────────────────────────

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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: result.value.id, action: "faculty_created", entityType: "faculty", entityId: result.value.id });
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
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, setFacultyLicenseBodySchema);
    const result = await svc.setFacultyLicense(
      id,
      body.plan,
      body.licenseActive,
      body.licenseExpiresAt ? new Date(body.licenseExpiresAt) : null,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/faculties/:id", async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteFaculty(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: id, action: "faculty_deleted", entityType: "faculty", entityId: id });
    return c.json({ message: "Fakultet obrisan" });
  });

  // ── Departments ─────────────────────────────────────────────────────────────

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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: body.facultyId, action: "department_created", entityType: "department", entityId: result.value.id });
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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "department_archived", entityType: "department", entityId: id });
    return c.json({ message: "Departman obrisan" });
  });

  // ── Chairs ──────────────────────────────────────────────────────────────────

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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "chair_created", entityType: "chair", entityId: result.value.id });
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
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "chair_archived", entityType: "chair", entityId: id });
    return c.json({ message: "Katedra obrisana" });
  });

  return r;
}
