import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../middleware/validate";
import type { IAdminService } from "../../Domain/services/admin/IAdminService";
import type { IInstitutionService } from "../../Domain/services/institution/IInstitutionService";
import {
  createFacultyManagerSchema, updateFacultyManagerSchema, activateSchema,
  updateInstitutionSchema, updateStudentFacultySchema,
  createUniversitySchema, updateUniversitySchema,
  uploadFacultyLogoSchema,
  idParamSchema, facultyIdParamSchema, pagedEntityQuerySchema,
  studentPagedQuerySchema, facultiesByUniversityQuerySchema,
} from "../schemas/adminSchemas";

export function createAdminRouter(adminService: IAdminService, institutionService: IInstitutionService): Hono {
  const r = new Hono();

  r.use("*", authenticate);
  r.use("*", authorize("super_admin"));

  // ── Faculty Managers ────────────────────────────────────────────────────────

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
    if (!body) return c.res;
    const result = await adminService.createFacultyManager(body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { passwordHash: _, ...safe } = result.value;
    return c.json(safe, 201);
  });

  r.patch("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateFacultyManagerSchema);
    if (!body) return c.res;
    const result = await adminService.updateFacultyManager(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer ažuriran" });
  });

  r.patch("/faculty-managers/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await adminService.updateFacultyManager(id, { isActive: body.isActive });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status menadžera ažuriran" });
  });

  r.delete("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.deleteFacultyManager(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer obrisan" });
  });

  // ── Assistants ──────────────────────────────────────────────────────────────

  r.get("/assistants", async (c) => {
    const query = parseQuery(c, pagedEntityQuerySchema);
    const result = await adminService.getAllAssistantsPaged({ page: query.page, limit: query.limit }, query.search, query.universityId, query.facultyId);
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
    if (!body) return c.res;
    const result = await adminService.updateAssistantInstitution(id, {
      universityId: body.universityId ?? null,
      facultyId: body.facultyId ?? null,
      departmentId: body.departmentId ?? null,
      chairId: body.chairId ?? null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Institucionalna veza ažurirana" });
  });

  r.patch("/assistants/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await adminService.activateAssistant(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status asistenta ažuriran" });
  });

  // ── Students ────────────────────────────────────────────────────────────────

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
    if (!body) return c.res;
    const result = await adminService.activateStudent(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status studenta ažuriran" });
  });

  r.patch("/students/:id/faculty", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateStudentFacultySchema);
    if (!body) return c.res;
    const result = await adminService.updateStudentFaculty(id, body.universityId ?? null, body.facultyId ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fakultet studenta promenjen. Prethodni podaci su obrisani." });
  });

  // ── Institutions ────────────────────────────────────────────────────────────

  r.get("/universities", async (c) => {
    const result = await institutionService.getAllUniversities();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await institutionService.getUniversityById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/universities", async (c) => {
    const body = await parseBody(c, createUniversitySchema);
    if (!body) return c.res;
    const result = await institutionService.createUniversity({ name: body.name, shortName: body.shortName, city: body.city ?? null, country: null, contactEmail: null, website: null, plan: "starter", licenseActive: null, licenseExpiresAt: null, licenseUpdatedAt: null, isActive: true });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateUniversitySchema);
    if (!body) return c.res;
    const result = await institutionService.updateUniversity(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/universities/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await institutionService.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Univerzitet obrisan" });
  });

  r.get("/faculties", async (c) => {
    const { universityId } = parseQuery(c, facultiesByUniversityQuerySchema);
    const result = await institutionService.getFacultiesByUniversity(universityId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, uploadFacultyLogoSchema);
    const result = await institutionService.uploadFacultyLogo(id, body.logoBase64);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await institutionService.deleteFacultyLogo(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
