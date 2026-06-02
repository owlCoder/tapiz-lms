import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  createFacultyManagerSchema, updateFacultyManagerSchema, activateSchema,
  updateInstitutionSchema, updateStudentFacultySchema,
  idParamSchema, facultyIdParamSchema, pagedEntityQuerySchema,
  studentPagedQuerySchema, uploadFacultyLogoSchema,
} from "../../schemas/admin/adminSchemas";
import { createAdminUniversityRouter } from "./adminUniversityRoutes";

export function createAdminRouter(adminService: IAdminService, institutionService: IInstitutionService, auditService?: IAuditService): Hono {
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
    const result = await adminService.createFacultyManager(body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { passwordHash: _, ...safe } = result.value;
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: body.facultyId ?? null, action: "manager_created", entityType: "faculty_manager", entityId: safe.id });
    return c.json(safe, 201);
  });

  r.patch("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateFacultyManagerSchema);
    const result = await adminService.updateFacultyManager(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Menadžer ažuriran" });
  });

  r.patch("/faculty-managers/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.updateFacultyManager(id, { isActive: body.isActive });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status menadžera ažuriran" });
  });

  r.post("/faculty-managers/:id/reset-password", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.resetFacultyManagerPassword(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je resetovana", temporaryPassword: result.value.temporaryPassword });
  });

  r.delete("/faculty-managers/:id", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await adminService.deleteFacultyManager(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: "manager_deleted", entityType: "faculty_manager", entityId: id });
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
    const result = await adminService.updateAssistantInstitution(id, {
      universityId: body.universityId ?? null,
      facultyId: body.facultyId ?? null,
      departmentId: body.departmentId ?? null,
      chairId: body.chairId ?? null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: body.facultyId ?? null, action: "assistant_institution_changed", entityType: "assistant", entityId: id });
    return c.json({ message: "Institucionalna veza ažurirana" });
  });

  r.patch("/assistants/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.activateAssistant(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: body.isActive ? "assistant_activated" : "assistant_deactivated", entityType: "assistant", entityId: id });
    return c.json({ message: "Status asistenta ažuriran" });
  });

  // ── Students ────────────────────────────────────────────────────────────────

  r.get("/students", async (c) => {
    const query = parseQuery(c, studentPagedQuerySchema);
    const result = await adminService.getAllStudentsPaged(
      { page: query.page, limit: query.limit },
      query.search, query.universityId, query.facultyId, query.smer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/students/:id/activate", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    const result = await adminService.activateStudent(id, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: null, action: body.isActive ? "student_activated" : "student_deactivated", entityType: "student", entityId: id });
    return c.json({ message: "Status studenta ažuriran" });
  });

  r.patch("/students/:id/faculty", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateStudentFacultySchema);
    const result = await adminService.updateStudentFaculty(id, body.universityId ?? null, body.facultyId ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const user = c.get("user");
    await auditService?.log({ actorId: user.sub, actorRole: user.role, facultyId: body.facultyId ?? null, action: "student_faculty_changed", entityType: "student", entityId: id });
    return c.json({ message: "Fakultet studenta promenjen. Prethodni podaci su obrisani." });
  });

  // ── Faculty Logo ────────────────────────────────────────────────────────────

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

  // ── Institutions ────────────────────────────────────────────────────────────

  r.route("/", createAdminUniversityRouter(institutionService, auditService));

  return r;
}
