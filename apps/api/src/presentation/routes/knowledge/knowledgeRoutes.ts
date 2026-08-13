import { timingSafeEqual } from "crypto";
import { Hono } from "hono";
import type { IQuizService } from "../../../Domain/services/knowledge/IQuizService";
import type { IQuestionBankService } from "../../../Domain/services/knowledge/IQuestionBankService";
import type { IPracticalActivityService } from "../../../Domain/services/knowledge/IPracticalActivityService";
import type { ISubmissionGradingService } from "../../../Domain/services/knowledge/ISubmissionGradingService";
import type { IQuestionTagService } from "../../../Domain/services/knowledge/IQuestionTagService";
import type { IQuizAvailabilityService } from "../../../Domain/services/knowledge/IQuizAvailabilityService";
import { createQuizRouter } from "./quizRoutes";
import { createBankRouter } from "./bankRoutes";
import { createPracticalRouter } from "./practicalRoutes";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { parseParams } from "../../middleware/validate";
import { parseBody } from "../../middleware/validate";
import { attemptIdParamSchema, quizSubmitBodySchema, saveDraftBodySchema, recordFocusEventsBodySchema } from "../../schemas/knowledge/quizSchemas";
import type { QuizSubmitFlushService } from "../../../Infrastructure/cache/quizSubmitFlush";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  questionBulkTagsSetContract,
  questionTagsSetContract,
  tagContractManifest,
  tagDeleteContract,
  tagUpdateContract,
} from "../../contracts/knowledge/tagContracts";

export function createKnowledgeRouter(
  quizService: IQuizService,
  bankService: IQuestionBankService,
  practicalService: IPracticalActivityService,
  submissionService: ISubmissionGradingService,
  tagService?: IQuestionTagService,
  /** Per-team quiz availability windows (#52). Optional, mirroring `tagService`. */
  availabilityService?: IQuizAvailabilityService,
  quizSubmitFlush?: QuizSubmitFlushService,
): Hono {
  const r = new Hono();

  r.route("/quizzes",   createQuizRouter(quizService, availabilityService, quizSubmitFlush));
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
    const result = quizSubmitFlush
      ? await quizSubmitFlush.flushQuizSubmissions()
      : { flushed: 0, skipped: 0 };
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
    const result = await quizService.saveDraft({ attemptId, studentId: c.get("user").sub }, answers);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true }, 200);
  });

  // Lockdown mode (#41). Sits beside the draft route and shares its shape: student-owned, fired
  // during a live attempt, and never allowed to fail the attempt itself. Ownership and "still
  // open" are enforced in the repository's WHERE clause, so a foreign or submitted attempt is a
  // 404-equivalent rather than a silent write.
  r.post("/attempts/:attemptId/focus-events", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const body = await parseBody(c, recordFocusEventsBodySchema);
    const result = await quizService.recordFocusEvents({ attemptId, studentId: c.get("user").sub }, body.events);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true }, 200);
  });

  r.post("/attempts/:attemptId/submit", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const body = await parseBody(c, quizSubmitBodySchema);
    const result = await quizService.submitAttempt({ attemptId, studentId: c.get("user").sub }, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attempts/:attemptId/result", authenticate, authorize("student"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const result = await quizService.getAttemptResult({ attemptId, studentId: c.get("user").sub });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attempts/:attemptId/result-assistant", authenticate, authorize("assistant"), async (c) => {
    const { attemptId } = parseParams(c, attemptIdParamSchema);
    const result = await quizService.getAttemptResultForAssistant(attemptId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Tag routes that sit at /knowledge/tags and /knowledge/questions (not under /banks).
  // Preserve the legacy `if (tagService)` gate exactly: when no `tagService` is supplied, none of
  // these 4 routes are registered at all (404, not just unimplemented) — so the manifest is only
  // mounted in that branch, same as the legacy router never calling `r.patch("/tags/:tagId", ...)`
  // etc. otherwise.
  if (tagService) {
    mountContractRouter(r, tagContractManifest, {
      knowledgeTagUpdate: async (c, { params, body }) => {
        const result = await tagService.updateTag(params.tagId, c.get("user").sub, body.name.trim(), body.color);
        if (!result.ok) return sendError(c, result.error, result.statusCode);
        return respond(c, tagUpdateContract, 200, result.value);
      },

      knowledgeTagDelete: async (c, { params }) => {
        const result = await tagService.deleteTag(params.tagId, c.get("user").sub);
        if (!result.ok) return sendError(c, result.error, result.statusCode);
        return respond(c, tagDeleteContract, 200, { message: "Tag obrisan" });
      },

      knowledgeQuestionBulkTagsSet: async (c, { body }) => {
        const result = await tagService.setBulkQuestionTags(c.get("user").sub, body.assignments);
        if (!result.ok) return sendError(c, result.error, result.statusCode);
        return respond(c, questionBulkTagsSetContract, 200, { message: "Tagovi postavljeni" });
      },

      knowledgeQuestionTagsSet: async (c, { params, body }) => {
        const result = await tagService.setQuestionTags(params.questionId, c.get("user").sub, body.tagIds);
        if (!result.ok) return sendError(c, result.error, result.statusCode);
        return respond(c, questionTagsSetContract, 200, { message: "Tagovi postavljeni" });
      },
    });
  }

  return r;
}
