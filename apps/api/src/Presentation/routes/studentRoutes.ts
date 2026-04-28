import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, parsePageQuery } from "../middleware/params";
import { IStudentService } from "../../Domain/services/facades/IStudentService";

export function createStudentRouter(studentService: IStudentService): Hono {
  const r = new Hono();
  const svc = studentService;

  // GET /api/students?page=1&limit=50
  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const search = c.req.query("search")?.trim() || undefined;
    const result = await svc.getAllStudentsPaged(query, search);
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
