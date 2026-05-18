import { Hono } from "hono";
import type { IFormService } from "../../Domain/services/facades/IFormService";
import { authenticate, authorize } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { sendError } from "../middleware/errorHandler";
import { intParam } from "../middleware/params";

export function createFormRouter(formService: IFormService): Hono {
  const r = new Hono();
  const svc = formService;

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.listAll();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", authenticate, authorize("assistant"), requireFeature("forms"), async (c) => {
    const { title, description, questions, openAt, closeAt } = await c.req.json();
    if (!title) return sendError(c, "Naslov je obavezan", 400);
    const result = await svc.create(c.get("user").sub, { title, description, questions, openAt, closeAt });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // Public routes before authenticated /:id routes
  r.get("/public/:token", async (c) => {
    const result = await svc.findPublicByToken(c.req.param("token"));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/public/:token/submit", async (c) => {
    const { answers } = await c.req.json();
    if (!answers || typeof answers !== "object") return sendError(c, "Odgovori su obavezni", 400);
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const result = await svc.submitResponse(c.req.param("token"), answers, ip);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Odgovor je sačuvan" }, 201);
  });

  // Get form by ID (details)
  r.get("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.findById(intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id", authenticate, authorize("assistant"), async (c) => {
    const { title, description, questions, isActive, openAt, closeAt } = await c.req.json();
    const result = await svc.update(intParam(c.req.param("id")), { title, description, questions, isActive, openAt, closeAt });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Forma ažurirana" });
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.delete(intParam(c.req.param("id")), c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Forma obrisana" });
  });

  r.get("/:id/responses", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getResponses(intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id/responses/:responseId", authenticate, authorize("assistant"), async (c) => {
    const { answers } = await c.req.json();
    if (!answers || typeof answers !== "object") return sendError(c, "Odgovori su obavezni", 400);
    const result = await svc.updateResponse(intParam(c.req.param("responseId")), c.get("user").sub, answers);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, "Odgovor nije pronađen ili nemate dozvolu", 403);
    return c.json({ message: "Odgovor ažuriran" });
  });

  r.delete("/:id/responses/:responseId", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.deleteResponse(intParam(c.req.param("responseId")), c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, "Odgovor nije pronađen ili nemate dozvolu", 403);
    return c.json({ message: "Odgovor obrisan" });
  });

  return r;
}