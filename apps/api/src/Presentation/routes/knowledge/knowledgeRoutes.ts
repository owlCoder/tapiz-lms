import { timingSafeEqual } from "crypto";
import { Hono } from "hono";
import type { IQuizService } from "../../../Domain/services/knowledge/IQuizService";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import { createQuizRouter } from "./quizRoutes";
import { createBankRouter } from "./bankRoutes";
import { createPracticalRouter } from "./practicalRoutes";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseParams } from "../../middleware/validate";
import { parseBody } from "../../middleware/validate";
import { attemptIdParamSchema, quizSubmitBodySchema, saveDraftBodySchema } from "../../schemas/knowledge/quizSchemas";
import { tagIdParamSchema, questionIdParamSchema, setQuestionTagsBodySchema, bulkSetQuestionTagsBodySchema, updateTagBodySchema } from "../../schemas/knowledge/bankSchemas";
import { flushQuizSubmissions } from "../../../Infrastructure/cache/quizSubmitFlush";

export function createKnowledgeRouter(
  quizService: IQuizService,
  bankService: IQuestionBankService,
  practicalService: IPracticalActivityService,
  submissionService: ISubmissionGradingService,
  tagService?: IQuestionTagService,
): Hono {
  const r = new Hono();

  r.route("/quizzes",   createQuizRouter(quizService));
  r.route("/banks",     createBankRouter(bankService, tagService));
  r.route("/practical", createPracticalRouter(practicalService, submissionService));

  // POST /flush — protected external cron endpoint; requires CRON_SECRET bearer token.
  // Separate from /attendance/flush: different cron frequency (1 min vs 1h).
  r.post("/flush", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const result = await flushQuizSubmissions();
    return c.json(result);
  });

  // Attempt routes sit at /knowledge/attempts (not under /quizzes)
  r.patch("/attempts/:attemptId/draft", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const body = await parseBody(c, saveDraftBodySchema);
    const answers: Record<number, number[]> = {};
    for (const [k, v] of Object.entries(body.answers)) {
      const qId = parseInt(k, 10);
      if (!isNaN(qId)) answers[qId] = v;
    }
    const result = await quizService.saveDraft(attemptId, c.get("user").sub, answers);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true }, 200);
  });

  r.post("/attempts/:attemptId/submit", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const body = await parseBody(c, quizSubmitBodySchema);
    const result = await quizService.submitAttempt(attemptId, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attempts/:attemptId/result", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const result = await quizService.getAttemptResult(attemptId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attempts/:attemptId/result-assistant", authenticate, authorize("assistant"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const result = await quizService.getAttemptResultForAssistant(attemptId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Tag routes that sit at /knowledge/tags and /knowledge/questions (not under /banks)
  if (tagService) {
    r.patch("/tags/:tagId", authenticate, authorize("assistant"), async (c) => {
      const { tagId } = parseParams(c, tagIdParamSchema);
      const body = await parseBody(c, updateTagBodySchema);
      const result = await tagService.updateTag(tagId, c.get("user").sub, body.name.trim(), body.color);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });

    r.delete("/tags/:tagId", authenticate, authorize("assistant"), async (c) => {
      const { tagId } = parseParams(c, tagIdParamSchema);
      const result = await tagService.deleteTag(tagId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json({ message: "Tag obrisan" });
    });

    r.put("/questions/bulk-tags", authenticate, authorize("assistant"), async (c) => {
      const body = await parseBody(c, bulkSetQuestionTagsBodySchema);
      const result = await tagService.setBulkQuestionTags(body.assignments);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json({ message: "Tagovi postavljeni" });
    });

    r.put("/questions/:questionId/tags", authenticate, authorize("assistant"), async (c) => {
      const { questionId } = parseParams(c, questionIdParamSchema);
      const body = await parseBody(c, setQuestionTagsBodySchema);
      const result = await tagService.setQuestionTags(questionId, c.get("user").sub, body.tagIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json({ message: "Tagovi postavljeni" });
    });
  }

  return r;
}
