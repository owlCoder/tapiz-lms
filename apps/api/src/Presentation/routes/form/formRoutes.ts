import { Hono } from "hono";
import type { IFormService } from "../../../Domain/services/form/IFormService";
import type { IFormStudentService } from "../../../Domain/services/form/IFormStudentService";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  createFormSchema, formIdParamSchema, formSubjectParamSchema, responseIdParamSchema, submitResponseSchema,
  tokenParamSchema, updateFormSchema, updateResponseSchema,
  shareFormSchema, shareAssistantParamSchema,
} from "../../schemas/formSchemas";

export function createFormRouter(formService: IFormService, formStudentService: IFormStudentService): Hono {
  const r = new Hono();
  const svc = formService;
  const studentSvc = formStudentService;

  // Public routes before authenticated /:id routes
  r.get("/public/:token", async (c) => {
    const { token } = parseParams(c, tokenParamSchema);
    const result = await svc.findPublicByToken(token);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/public/:token/results", async (c) => {
    const { token } = parseParams(c, tokenParamSchema);
    const [statsResult, dataResult] = await Promise.all([
      svc.getResponseStatsByToken(token),
      svc.getPublicResponsesData(token),
    ]);
    if (!statsResult.ok) return sendError(c, statsResult.error, statsResult.statusCode);
    if (!statsResult.value) return c.json({ error: "Forma nije pronađena" }, 404);
    if (!dataResult.ok) return sendError(c, dataResult.error, dataResult.statusCode);
    return c.json({ stats: statsResult.value, data: dataResult.value ?? null });
  });

  r.post("/public/:token/submit", async (c) => {
    const { token } = parseParams(c, tokenParamSchema);
    const body = await parseBody(c, submitResponseSchema);
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const result = await svc.submitResponse(token, body.answers, ip);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Odgovor je sačuvan" }, 201);
  });

  // --- student routes (subject-linked forms) — must precede the assistant guard below ---
  r.get("/subject/:subjectId/open", authenticate, authorize("student"), async (c) => {
    const { subjectId } = parseParams(c, formSubjectParamSchema);
    const result = await studentSvc.listOpenForSubject(subjectId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:id/student-view", authenticate, authorize("student"), async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await studentSvc.getForFill(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.FORM_NOT_AVAILABLE), 403);
    return c.json(result.value);
  });

  r.get("/:id/my-response", authenticate, authorize("student"), async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await studentSvc.getMyResponse(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/submit-auth", authenticate, authorize("student"), async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const body = await parseBody(c, submitResponseSchema);
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const result = await studentSvc.submitAsStudent(id, c.get("user").sub, body.answers, ip);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Odgovor je sačuvan", id: result.value.id }, 201);
  });

  r.use("*", authenticate, authorize("assistant"), requireFeature("forms"));

  r.get("/", async (c) => {
    const result = await svc.listForAssistant(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", async (c) => {
    const body = await parseBody(c, createFormSchema);
    const result = await svc.create(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.findByIdForAssistant(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.FORM_NOT_FOUND_OR_FORBIDDEN), 403);
    return c.json(result.value);
  });

  r.put("/:id", async (c) => {
    const body = await parseBody(c, updateFormSchema);
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.update(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Forma ažurirana" });
  });

  r.delete("/:id", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.delete(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Forma obrisana" });
  });

  r.get("/:id/responses", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.getResponses(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:id/response-stats", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.getResponseStats(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id/responses/:responseId", async (c) => {
    const body = await parseBody(c, updateResponseSchema);
    const { responseId } = parseParams(c, responseIdParamSchema);
    const result = await svc.updateResponse(responseId, c.get("user").sub, body.answers);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.RESPONSE_NOT_FOUND_OR_FORBIDDEN), 403);
    return c.json({ message: "Odgovor ažuriran" });
  });

  r.delete("/:id/responses/:responseId", async (c) => {
    const { responseId } = parseParams(c, responseIdParamSchema);
    const result = await svc.deleteResponse(responseId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.RESPONSE_NOT_FOUND_OR_FORBIDDEN), 403);
    return c.json({ message: "Odgovor obrisan" });
  });

  // --- shares (owner only) ---
  r.get("/:id/shares", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const result = await svc.listShares(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/shares", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const body = await parseBody(c, shareFormSchema);
    const result = await svc.share(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Forma podeljena" }, 201);
  });

  r.delete("/:id/shares/:assistantId", async (c) => {
    const { id } = parseParams(c, formIdParamSchema);
    const { assistantId } = parseParams(c, shareAssistantParamSchema);
    const result = await svc.unshare(id, c.get("user").sub, assistantId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Deljenje uklonjeno" });
  });

  return r;
}
