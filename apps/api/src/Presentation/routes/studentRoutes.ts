import { Hono } from "hono";
import type { IStudentService } from "../../Domain/services/IStudentService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam } from "../middleware/params";

export function createStudentRouter(studentService: IStudentService): Hono {
  const r = new Hono();
  const svc = studentService;

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getAllStudents();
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
