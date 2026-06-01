import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import {
  bankIdParamSchema,
  bankNameBodySchema,
  bulkQuestionsBodySchema,
  createQuestionBodySchema,
  createTagBodySchema,
  drawByDistributionBodySchema,
  drawRandomQuerySchema,
  importBankBodySchema,
  pageQuerySchema,
  questionsPageQuerySchema,
  questionIdParamSchema,
  subjectIdParamSchema,
  updateQuestionBodySchema,
} from "../../schemas/knowledge/bankSchemas";

export function createBankRouter(
  bankService: IQuestionBankService,
  tagService?: IQuestionTagService,
): Hono {
  const r = new Hono();

  // ── Banks ──────────────────────────────────────────────────────────────────

  // GET /knowledge/banks/subject/:subjectId
  r.get("/subject/:subjectId", authenticate, authorize("assistant"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { page, limit } = parseQuery(c, pageQuerySchema);
    const result = await bankService.getBanksPaged(subjectId, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId/delete-summary
  r.get("/:bankId/delete-summary", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const result = await bankService.getDeleteSummary(c.get("user").sub, bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId/attempts-export
  r.get("/:bankId/attempts-export", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const result = await bankService.getAttemptsExport(c.get("user").sub, bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId
  r.get("/:bankId", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const result = await bankService.getBankDetail(bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId/questions?page=1&limit=10&search=...
  r.get("/:bankId/questions", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const { page, limit, search } = parseQuery(c, questionsPageQuerySchema);
    const result = await bankService.getQuestionsPaged(bankId, { page, limit, search });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/banks/:bankId/random?count=N
  r.get("/:bankId/random", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const { count } = parseQuery(c, drawRandomQuerySchema);
    const result = await bankService.drawRandomQuestions(bankId, count);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/banks/subject/:subjectId/import
  r.post("/subject/:subjectId/import", authenticate, authorize("assistant"), requireFeature("quizzes"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, importBankBodySchema);
    const result = await bankService.importBank(c.get("user").sub, subjectId, body.name, body.questions);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /knowledge/banks/subject/:subjectId
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("quizzes"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, bankNameBodySchema);

    const result = await bankService.createBank(c.get("user").sub, subjectId, { name: body.name });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/banks/:bankId
  r.patch("/:bankId", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const body = await parseBody(c, bankNameBodySchema);

    const result = await bankService.updateBank(c.get("user").sub, bankId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/banks/:bankId
  r.delete("/:bankId", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);

    const result = await bankService.deleteBank(c.get("user").sub, bankId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Banka pitanja obrisana" });
  });

  // ── Questions ──────────────────────────────────────────────────────────────

  // POST /knowledge/banks/:bankId/questions
  r.post("/:bankId/questions", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const body = await parseBody(c, createQuestionBodySchema);

    const result = await bankService.addQuestion(c.get("user").sub, bankId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /knowledge/banks/:bankId/questions/bulk
  r.post("/:bankId/questions/bulk", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const body = await parseBody(c, bulkQuestionsBodySchema);

    const result = await bankService.addQuestionsBulk(c.get("user").sub, bankId, body.questions);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/banks/:bankId/questions/:questionId
  r.patch("/:bankId/questions/:questionId", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const { questionId } = parseParams(c, questionIdParamSchema);
    const body = await parseBody(c, updateQuestionBodySchema);

    const result = await bankService.updateQuestion(c.get("user").sub, bankId, questionId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/banks/:bankId/questions/:questionId
  r.delete("/:bankId/questions/:questionId", authenticate, authorize("assistant"), async (c) => {
    const { bankId } = parseParams(c, bankIdParamSchema);
    const { questionId } = parseParams(c, questionIdParamSchema);

    const result = await bankService.deleteQuestion(c.get("user").sub, bankId, questionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Pitanje obrisano" });
  });

  // ── Tags ───────────────────────────────────────────────────────────────────

  if (tagService) {
    r.get("/:bankId/tags", authenticate, authorize("assistant"), async (c) => {
      const { bankId } = parseParams(c, bankIdParamSchema);
      const result = await tagService.listTags(bankId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });

    r.post("/:bankId/tags", authenticate, authorize("assistant"), async (c) => {
      const { bankId } = parseParams(c, bankIdParamSchema);
      const body = await parseBody(c, createTagBodySchema);
      const result = await tagService.createTag(bankId, c.get("user").sub, body.name.trim(), body.color);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value, 201);
    });

    r.post("/:bankId/draw-by-distribution", authenticate, authorize("assistant"), async (c) => {
      const { bankId } = parseParams(c, bankIdParamSchema);
      const body = await parseBody(c, drawByDistributionBodySchema);
      const result = await tagService.drawByDistribution(bankId, c.get("user").sub, body.distribution);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });
  }

  return r;
}
