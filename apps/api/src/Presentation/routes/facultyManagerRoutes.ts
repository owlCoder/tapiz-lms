import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams } from "../middleware/validate";
import type { IFacultyManagerService } from "../../Domain/services/facultyManager/IFacultyManagerService";
import {
  createDepartmentSchema, updateDepartmentSchema,
  createChairSchema, updateChairSchema,
  createAssistantSchema, updateAssistantSchema, activateSchema,
  idParamSchema, departmentIdParamSchema,
} from "../schemas/facultyManagerSchemas";

export function createFacultyManagerRouter(fmService: IFacultyManagerService): Hono {
  const r = new Hono();

  r.use("*", authenticate);
  r.use("*", authorize("faculty_manager"));

  // ── Profile ─────────────────────────────────────────────────────────────────

  r.get("/me", async (c) => {
    const result = await fmService.getProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, "Korisnik nije pronađen", 404);
    const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
    return c.json(safe);
  });

  // ── Departments ─────────────────────────────────────────────────────────────

  r.get("/departments", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const result = await fmService.getDepartments(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/departments", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const body = await parseBody(c, createDepartmentSchema);
    if (!body) return c.res;
    const result = await fmService.createDepartment(facultyId, body.name, body.shortName);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/departments/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateDepartmentSchema);
    if (!body) return c.res;
    const result = await fmService.updateDepartment(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/departments/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.deleteDepartment(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Departman obrisan" });
  });

  // ── Chairs ──────────────────────────────────────────────────────────────────

  r.get("/departments/:deptId/chairs", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await fmService.getChairs(deptId, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/chairs", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const body = await parseBody(c, createChairSchema);
    if (!body) return c.res;
    const result = await fmService.createChair(body.departmentId, facultyId, body.name, body.shortName);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/chairs/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateChairSchema);
    if (!body) return c.res;
    const result = await fmService.updateChair(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/chairs/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.deleteChair(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Katedra obrisana" });
  });

  // ── Assistants ──────────────────────────────────────────────────────────────

  r.get("/assistants", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const result = await fmService.getAssistants(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/assistants/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.getAssistantById(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/assistants", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const body = await parseBody(c, createAssistantSchema);
    if (!body) return c.res;
    const result = await fmService.createAssistant(facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/assistants/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, updateAssistantSchema);
    if (!body) return c.res;
    const result = await fmService.updateAssistant(id, facultyId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent ažuriran" });
  });

  r.patch("/assistants/:id/activate", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await fmService.activateAssistant(id, facultyId, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status asistenta ažuriran" });
  });

  // ── Students ────────────────────────────────────────────────────────────────

  r.get("/students", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const result = await fmService.getStudents(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/students/:id", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const result = await fmService.getStudentById(id, facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/students/:id/activate", async (c) => {
    const user = c.get("user");
    const facultyId = user.facultyId;
    if (!facultyId) return sendError(c, "Nije dodeljen fakultet", 400);
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, activateSchema);
    if (!body) return c.res;
    const result = await fmService.activateStudent(id, facultyId, body.isActive);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Status studenta ažuriran" });
  });

  return r;
}
