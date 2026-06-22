import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { SuccessCode } from "../../../shared/successCode";
import { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import {
  createSubjectSchema, updateSubjectSchema, reorderSchema,
  enrollStudentSchema, enrollStudentsBulkSchema, addAssistantSchema,
  subjectIdParamSchema, idParamSchema, subjectStudentParamSchema,
  subjectAssistantParamSchema, availableStudentsQuerySchema,
} from "../../schemas/subjectSchemas";

export function createSubjectRouter(subjectService: ISubjectService): Hono {
  const r = new Hono();
  const svc = subjectService;

  r.get("/", authenticate, async (c) => {
    const result = await svc.getAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:subjectId/available-students", authenticate, authorize("assistant"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const query = parseQuery(c, availableStudentsQuerySchema);
    const result = await subjectService.getAvailableStudents(
      subjectId,
      { page: query.page, limit: query.limit },
      { smer: query.smer, enrollmentYear: query.enrollmentYear, search: query.search },
    );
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
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.selfEnrollStudent(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Uspešno ste se upisali na predmet" });
  });

  r.delete("/:id/self-enroll", authenticate, authorize("student"), async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.selfUnenrollStudent(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Uspešno ste se odjavili sa predmeta" });
  });

  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const user = c.get("user");
    const body = await parseBody(c, createSubjectSchema);
    const result = await svc.create(user.sub, body, user.plan);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/reorder", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, reorderSchema);
    const result = await svc.reorder(c.get("user").sub, body.orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Redosled predmeta sačuvan" });
  });

  r.patch("/:id/activate", authenticate, authorize("assistant"), async (c) => {
    const user = c.get("user");
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.activate(user.sub, id, user.plan);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Predmet aktiviran" });
  });

  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateSubjectSchema);
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.update(c.get("user").sub, id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.deactivate(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Predmet deaktiviran" });
  });

  r.get("/:id/students", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.getSubjectStudents(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/enroll", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, enrollStudentSchema);
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.enrollStudent(c.get("user").sub, id, parseInt(String(body.studentId)));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Student upisan na predmet" });
  });

  r.post("/:id/enroll-bulk", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, enrollStudentsBulkSchema);
    const { id: subjectId } = parseParams(c, idParamSchema);
    const ids = body.studentIds.map(id => parseInt(String(id)));
    const result = await svc.enrollStudentsBulk(c.get("user").sub, subjectId, ids);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { enrolled, duplicates } = result.value;
    return sendSuccess(c, SuccessCode.STUDENTS_BULK_ENROLLED, {
      params: { enrolled: enrolled.length, duplicates: duplicates.length },
      extra: { enrolled: enrolled.length, duplicates: duplicates.length },
    });
  });

  r.delete("/:id/enroll/:studentId", authenticate, authorize("assistant"), async (c) => {
    const { id, studentId } = parseParams(c, subjectStudentParamSchema);
    const result = await svc.unenrollStudent(c.get("user").sub, id, studentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Student otpisan sa predmeta" });
  });

  r.get("/:id/assistants", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.getSubjectAssistants(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/assistants", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, addAssistantSchema);
    const { id } = parseParams(c, idParamSchema);
    const result = await svc.addAssistant(c.get("user").sub, id, parseInt(String(body.assistantId)));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent dodat na predmet" }, 201);
  });

  r.delete("/:id/assistants/:assistantId", authenticate, authorize("assistant"), async (c) => {
    const { id, assistantId } = parseParams(c, subjectAssistantParamSchema);
    const result = await svc.removeAssistant(c.get("user").sub, id, assistantId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Asistent uklonjen sa predmeta" });
  });

  return r;
}
