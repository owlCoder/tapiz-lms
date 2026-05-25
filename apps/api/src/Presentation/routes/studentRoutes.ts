import { Hono } from "hono";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam, parsePageQuery } from "@Presentation/middleware/params";
import { IStudentBaseService } from "@Domain/services/student/IStudentBaseService";

export function createStudentRouter(studentService: IStudentBaseService): Hono {
  const r = new Hono();
  const svc = studentService;

  // GET /api/students?page=1&limit=50&search=&smer=PR&enrollmentYear=2022
  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const search = c.req.query("search")?.trim() || undefined;
    const smer = c.req.query("smer")?.trim().toUpperCase() || undefined;
    const enrollmentYear = c.req.query("enrollmentYear") ? parseInt(c.req.query("enrollmentYear")!, 10) : undefined;
    const sortField = c.req.query("sortField") || undefined;
    const sortDir = (c.req.query("sortDir") === "desc" ? "desc" : "asc") as "asc" | "desc";
    const result = await svc.getAllStudentsPaged(query, search, smer, enrollmentYear, sortField, sortDir);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/me", authenticate, authorize("student"), async (c) => {
    const result = await svc.getProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.updateStudent(intParam(c.req.param("id")), await c.req.json());
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
