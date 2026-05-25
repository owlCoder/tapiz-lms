import { Hono } from "hono";
import type { ITodoService } from "@Domain/services/todo/ITodoService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { parseBody } from "@Presentation/middleware/validate";
import { intParam } from "@Presentation/middleware/params";
import { createTodoSchema, updateTodoSchema } from "@Presentation/schemas/todoSchemas";

export function createTodoRouter(todoService: ITodoService): Hono {
  const r = new Hono();

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await todoService.list(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, createTodoSchema);
    if (!body) return c.res;
    const result = await todoService.create(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateTodoSchema);
    if (!body) return c.res;
    const result = await todoService.update(intParam(c.req.param("id")), c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await todoService.delete(intParam(c.req.param("id")), c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  return r;
}
