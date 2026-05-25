import { Hono } from "hono";
import type { INewsService } from "../../Domain/services/news/INewsService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody } from "../middleware/validate";
import { intParam } from "../middleware/params";
import { createNewsSchema, updateNewsSchema } from "../schemas/newsSchemas";

export function createNewsRouter(newsService: INewsService): Hono {
  const r = new Hono();

  r.get("/public", async (c) => {
    const result = await newsService.listPublic();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/", authenticate, authorize("super_admin"), async (c) => {
    const result = await newsService.listAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", authenticate, authorize("super_admin"), async (c) => {
    const body = await parseBody(c, createNewsSchema);
    if (!body) return c.res;
    const result = await newsService.create(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id", authenticate, authorize("super_admin"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const body = await parseBody(c, updateNewsSchema);
    if (!body) return c.res;
    const result = await newsService.update(id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("super_admin"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const result = await newsService.delete(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  return r;
}

