import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { IStudentBaseService } from "../../../Domain/services/student/IStudentBaseService";
import { studentIdParamSchema, studentListQuerySchema, updateStudentBodySchema } from "../../schemas/studentSchemas";

export function createStudentRouter(studentService: IStudentBaseService): Hono {
  const r = new Hono();
  const svc = studentService;

  r.get("/filter-options", authenticate, authorize("assistant"), async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await svc.getFilterOptions(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const queryData = parseQuery(c, studentListQuerySchema);
    const query = { page: queryData.page, limit: queryData.limit };
    const search = queryData.search || undefined;
    const smer = queryData.smer?.toUpperCase() || undefined;
    const enrollmentYear = queryData.enrollmentYear;
    const sortField = queryData.sortField;
    const sortDir = queryData.sortDir;
    const result = await svc.getAllStudentsPaged(query, search, smer, enrollmentYear, sortField, sortDir, c.get("user").facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/pending", authenticate, authorize("assistant"), async (c) => {
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await svc.getPendingStudents(facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/me", authenticate, authorize("student"), async (c) => {
    const result = await svc.getProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, studentIdParamSchema);
    const body = await parseBody(c, updateStudentBodySchema);
    const result = await svc.updateStudent(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
