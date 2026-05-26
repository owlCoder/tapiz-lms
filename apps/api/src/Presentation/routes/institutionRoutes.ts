import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams } from "../middleware/validate";
import type { IInstitutionService } from "../../Domain/services/institution/IInstitutionService";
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
  universityIdParamSchema,
  updateChairBodySchema,
  updateDepartmentBodySchema,
  updateFacultyBodySchema,
  updateUniversityBodySchema,
} from "../schemas/institutionSchemas";

export function createInstitutionRouter(institutionService: IInstitutionService): Hono {
  const r = new Hono();
  const svc = institutionService;

  // ── Public browse (za registraciju / profil) ────────────────────────────────

  r.get("/universities", async (c) => {
    const result = await svc.getAllUniversities();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/universities/:univId/faculties", async (c) => {
    const { univId } = parseParams(c, universityIdParamSchema);
    const result = await svc.getFacultiesByUniversity(univId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/faculties/:facId/departments", authenticate, async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    const result = await svc.getDepartmentsByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/departments/:deptId/chairs", authenticate, async (c) => {
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await svc.getChairsByDepartment(deptId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── Admin CRUD — Universities ───────────────────────────────────────────────

  r.post("/admin/universities", authenticate, authorize("super_admin"), async (c) => {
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
    return c.json(result.value, 201);
  });

  r.patch("/admin/universities/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateUniversityBodySchema);
    const result = await svc.updateUniversity(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/admin/universities/:id/license", authenticate, authorize("super_admin"), async (c) => {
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

  r.delete("/admin/universities/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Univerzitet obrisan" });
  });

  // ── Admin CRUD — Faculties ──────────────────────────────────────────────────

  r.post("/admin/faculties", authenticate, authorize("super_admin"), async (c) => {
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
    return c.json(result.value, 201);
  });

  r.patch("/admin/faculties/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateFacultyBodySchema);
    const result = await svc.updateFaculty(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/admin/faculties/:id/license", authenticate, authorize("super_admin"), async (c) => {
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

  r.delete("/admin/faculties/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteFaculty(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fakultet obrisan" });
  });

  // ── Admin CRUD — Departments ────────────────────────────────────────────────

  r.get("/admin/faculties/:facId/departments", authenticate, authorize("super_admin"), async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    const result = await svc.getDepartmentsByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/admin/departments", authenticate, authorize("super_admin"), async (c) => {
    const body = await parseBody(c, createDepartmentBodySchema);
    const result = await svc.createDepartment({
      facultyId: body.facultyId,
      name: body.name,
      shortName: body.shortName ?? null,
      isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/admin/departments/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateDepartmentBodySchema);
    const result = await svc.updateDepartment(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/admin/departments/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteDepartment(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Departman obrisan" });
  });

  // ── Admin CRUD — Chairs ─────────────────────────────────────────────────────

  r.get("/admin/departments/:deptId/chairs", authenticate, authorize("super_admin"), async (c) => {
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await svc.getChairsByDepartment(deptId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/admin/chairs", authenticate, authorize("super_admin"), async (c) => {
    const body = await parseBody(c, createChairBodySchema);
    const result = await svc.createChair({
      departmentId: body.departmentId,
      name: body.name,
      shortName: body.shortName ?? null,
      isActive: true,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/admin/chairs/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const body = await parseBody(c, updateChairBodySchema);
    const result = await svc.updateChair(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/admin/chairs/:id", authenticate, authorize("super_admin"), async (c) => {
    const { id } = parseParams(c, entityIdParamSchema);
    const result = await svc.deleteChair(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Katedra obrisana" });
  });

  return r;
}
