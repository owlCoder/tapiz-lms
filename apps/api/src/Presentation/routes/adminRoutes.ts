import { Hono } from "hono";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { parseBody } from "@Presentation/middleware/validate";
import { intParam, parsePageQuery } from "@Presentation/middleware/params";
import type { IAdminService } from "@Domain/services/admin/IAdminService";
import type { IInstitutionService } from "@Domain/services/institution/IInstitutionService";
import {
  createFacultyManagerSchema, updateFacultyManagerSchema, activateSchema,
  updateInstitutionSchema, updateStudentFacultySchema,
  createUniversitySchema, updateUniversitySchema,
} from "@Presentation/schemas/adminSchemas";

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
    const facId = intParam(c.req.param("facId"));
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
    const id = intParam(c.req.param("id"));
    const body = await parseBody(c, updateFacultyManagerSchema);
    if (!body) return c.res;
    const result = await adminService.updateFacultyManager(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer ažuriran" });
  });

  r.patch("/faculty-managers/:id/activate", async (c) => {
    const id = intParam(c.req.param("id"));
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await adminService.updateFacultyManager(id, { isActive: body.isActive });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status menadžera ažuriran" });
  });

  r.delete("/faculty-managers/:id", async (c) => {
    const id = intParam(c.req.param("id"));
    const result = await adminService.deleteFacultyManager(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer obrisan" });
  });

  // ── Assistants ──────────────────────────────────────────────────────────────

  r.get("/assistants", async (c) => {
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const search = c.req.query("search");
    const universityId = c.req.query("universityId") ? Number(c.req.query("universityId")) : undefined;
    const facultyId = c.req.query("facultyId") ? Number(c.req.query("facultyId")) : undefined;
    const result = await adminService.getAllAssistantsPaged(query, search, universityId, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/assistants/:id", async (c) => {
    const id = intParam(c.req.param("id"));
    const result = await adminService.getAssistantById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/assistants/:id/institution", async (c) => {
    const id = intParam(c.req.param("id"));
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
    const id = intParam(c.req.param("id"));
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await adminService.activateAssistant(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status asistenta ažuriran" });
  });

  // ── Students ────────────────────────────────────────────────────────────────

  r.get("/students", async (c) => {
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const search = c.req.query("search");
    const universityId = c.req.query("universityId") ? Number(c.req.query("universityId")) : undefined;
    const facultyId = c.req.query("facultyId") ? Number(c.req.query("facultyId")) : undefined;
    const smer = c.req.query("smer") ?? undefined;
    const result = await adminService.getAllStudentsPaged(query, search, universityId, facultyId, smer);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/students/:id/activate", async (c) => {
    const id = intParam(c.req.param("id"));
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await adminService.activateStudent(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status studenta ažuriran" });
  });

  r.patch("/students/:id/faculty", async (c) => {
    const id = intParam(c.req.param("id"));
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
    const id = intParam(c.req.param("id"));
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
    const id = intParam(c.req.param("id"));
    const body = await parseBody(c, updateUniversitySchema);
    if (!body) return c.res;
    const result = await institutionService.updateUniversity(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/universities/:id", async (c) => {
    const id = intParam(c.req.param("id"));
    const result = await institutionService.deleteUniversity(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Univerzitet obrisan" });
  });

  r.get("/faculties", async (c) => {
    const univId = c.req.query("universityId");
    if (univId) {
      const result = await institutionService.getFacultiesByUniversity(parseInt(univId));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    }
    return sendError(c, "universityId je obavezan", 400);
  });

  r.post("/faculties/:id/logo", async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    let body: { logoBase64?: string };
    try { body = await c.req.json(); } catch { return sendError(c, "Neispravan JSON zahtev", 400); }
    if (!body.logoBase64) return sendError(c, "Polje 'logoBase64' je obavezno", 400);
    const result = await institutionService.uploadFacultyLogo(id, body.logoBase64);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/faculties/:id/logo", async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const result = await institutionService.deleteFacultyLogo(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
