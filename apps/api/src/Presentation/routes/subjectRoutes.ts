import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, parsePageQuery } from "../middleware/params";
import { ISubjectService } from "../../Domain/services/subject/ISubjectService";

export function createSubjectRouter(subjectService: ISubjectService): Hono {
  const r = new Hono();
  const svc = subjectService;

  r.get("/", authenticate, async (c) => {
    const result = await svc.getAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:subjectId/available-students", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const smer = c.req.query("smer");
    const enrollmentYear = c.req.query("enrollmentYear") ? parseInt(c.req.query("enrollmentYear")!) : undefined;
    const search = c.req.query("search")?.trim();
    const result = await subjectService.getAvailableStudents(subjectId, query, { smer, enrollmentYear, search });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/my", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getMySubjects(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/my/inactive", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getInactiveSubjects(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/enrolled", authenticate, authorize("student", "assistant"), async (c) => {
    const result = await svc.getStudentSubjects(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/browsable", authenticate, authorize("student"), async (c) => {
    const result = await svc.getBrowsableSubjects(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/self-enroll", authenticate, authorize("student"), async (c) => {
    const result = await svc.selfEnrollStudent(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Uspešno ste se upisali na predmet" });
  });

  r.delete("/:id/self-enroll", authenticate, authorize("student"), async (c) => {
    const result = await svc.selfUnenrollStudent(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Uspešno ste se odjavili sa predmeta" });
  });

  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const { name, code, academicYear, absenceThreshold, smer } = await c.req.json();
    if (!name || !code) return sendError(c, "Naziv i šifra su obavezni", 400);
    const result = await svc.create(c.get("user").sub, { name, code, academicYear, absenceThreshold, smer });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/reorder", authenticate, authorize("assistant"), async (c) => {
    const { orderedIds } = await c.req.json();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0)
      return sendError(c, "orderedIds mora biti neprazan niz", 400);
    const result = await svc.reorder(c.get("user").sub, orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Redosled predmeta sačuvan" });
  });

  r.patch("/:id/activate", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.activate(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Predmet aktiviran" });
  });

  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.update(c.get("user").sub, intParam(c.req.param("id")), await c.req.json());
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.deactivate(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Predmet deaktiviran" });
  });

  r.get("/:id/students", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getSubjectStudents(intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/enroll", authenticate, authorize("assistant"), async (c) => {
    const { studentId } = await c.req.json();
    if (!studentId) return sendError(c, "studentId je obavezan", 400);
    const result = await svc.enrollStudent(c.get("user").sub, intParam(c.req.param("id")), parseInt(studentId));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Student upisan na predmet" });
  });

  r.post("/:id/enroll-bulk", authenticate, authorize("assistant"), async (c) => {
    const { studentIds } = await c.req.json();
    if (!Array.isArray(studentIds) || studentIds.length === 0)
      return sendError(c, "studentIds mora biti neprazan niz", 400);
    const subjectId = intParam(c.req.param("id"));
    const ids = (studentIds as unknown[]).map(id => parseInt(String(id)));
    const result = await svc.enrollStudentsBulk(c.get("user").sub, subjectId, ids);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { enrolled, duplicates } = result.value;
    return c.json({ message: `Upisano ${enrolled.length} studenata${duplicates.length > 0 ? `, ${duplicates.length} već upisano` : ""}`, enrolled: enrolled.length, duplicates: duplicates.length });
  });

  r.delete("/:id/enroll/:studentId", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.unenrollStudent(c.get("user").sub, intParam(c.req.param("id")), intParam(c.req.param("studentId")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Student otpisan sa predmeta" });
  });

  r.get("/:id/assistants", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getSubjectAssistants(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/assistants", authenticate, authorize("assistant"), async (c) => {
    const { assistantId } = await c.req.json();
    if (!assistantId) return sendError(c, "assistantId je obavezan", 400);
    const result = await svc.addAssistant(c.get("user").sub, intParam(c.req.param("id")), parseInt(assistantId));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent dodat na predmet" }, 201);
  });

  r.delete("/:id/assistants/:assistantId", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.removeAssistant(c.get("user").sub, intParam(c.req.param("id")), intParam(c.req.param("assistantId")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent uklonjen sa predmeta" });
  });

  return r;
}
