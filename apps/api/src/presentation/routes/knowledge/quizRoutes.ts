import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseParams, parseQuery } from "../../middleware/validate";
import type { IQuizService } from "../../../Domain/services/knowledge/IQuizService";
import type { IQuizAvailabilityService } from "../../../Domain/services/knowledge/IQuizAvailabilityService";
import { quizIdParamSchema } from "../../schemas/knowledge/quizSchemas";
import { pageQuerySchema, subjectIdParamSchema } from "../../schemas/knowledge/bankSchemas";
import type { QuizSubmitFlushService } from "../../../Infrastructure/cache/quizSubmitFlush";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  quizContractManifest,
  quizCreateContract,
  quizDeleteContract,
  quizDetailContract,
  quizQuestionStatsContract,
  quizResultsContract,
  quizSyncGradesContract,
  quizUpdateContract,
  quizAvailabilityListContract,
  quizAvailabilitySetContract,
  quizAvailabilityClearContract,
  quizMyAvailabilityContract,
} from "../../contracts/knowledge/quizContracts";

export function createQuizRouter(
  quizService: IQuizService,
  /**
   * Per-team availability windows (#52). Optional so existing callers/tests that only need the
   * quiz surface keep compiling; when absent the four availability routes are still mounted but
   * respond 501, rather than silently 404-ing and looking like a routing bug.
   */
  availabilityService?: IQuizAvailabilityService,
  quizSubmitFlush?: QuizSubmitFlushService,
): Hono {
  const r = new Hono();

  // GET /knowledge/quizzes/subject/:subjectId — NOT migrated to the contract pattern: the
  // response shape branches between a hand-rolled paged-and-filtered shape (student) and
  // `quizService.getQuizzesPaged`'s `PageResult` shape (everyone else). A single `respond()`
  // descriptor per status can't express that branch safely without risking a shape mismatch,
  // so this stays on the legacy hand-written handler. See migration report for details.
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const user = c.get("user");
    const caller = { id: user.sub, role: user.role };
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { page, limit } = parseQuery(c, pageQuerySchema);

    if (user.role === "student") {
      const result = await quizService.getQuizzes(subjectId, caller);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      const visibleQuizzes = result.value.filter(
        (q) => q.status === "open" || q.status === "closed"
      );

      const start = (page - 1) * limit;
      const pagedData = visibleQuizzes.slice(start, start + limit);

      return c.json({
        data: pagedData,
        total: visibleQuizzes.length,
        page,
        limit,
        totalPages: Math.ceil(visibleQuizzes.length / limit),
      });
    }

    const result = await quizService.getQuizzesPaged(subjectId, { page, limit }, caller);
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    return c.json(result.value);
  });

  // Drain the quiz-submit buffer on demand so the assistant sees just-submitted results without
  // waiting for the periodic cron. Global + lock-guarded (no-op if a flush is already running),
  // and best-effort: a flush failure must not block viewing results — the cron is the safety net.
  const drainBufferBeforeRead = async () => {
    try { await quizSubmitFlush?.flushQuizSubmissions(true); } catch { /* cron will catch up */ }
  };

  mountContractRouter(r, quizContractManifest, {
    knowledgeQuizDetail: async (c, { params }) => {
      const result = await quizService.getQuizDetail(params.quizId, { id: c.get("user").sub, role: c.get("user").role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizDetailContract, 200, result.value);
    },

    knowledgeQuizCreate: async (c, { params, body }) => {
      const result = await quizService.createQuiz(c.get("user").sub, params.subjectId, {
        ...body,
        scoreColumnId: body.scoreColumnId ?? undefined,
        penaltyPercent: body.penaltyPercent ?? undefined,
        drawCount: body.drawCount ?? undefined,
        showDetailedResults: body.showDetailedResults ?? undefined,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizCreateContract, 201, result.value);
    },

    knowledgeQuizUpdate: async (c, { params, body }) => {
      const result = await quizService.updateQuiz(c.get("user").sub, params.quizId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizUpdateContract, 200, result.value);
    },

    knowledgeQuizDelete: async (c, { params }) => {
      const result = await quizService.deleteQuiz(c.get("user").sub, params.quizId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizDeleteContract, 200, { message: "Kviz obrisan" });
    },

    knowledgeQuizResults: async (c, { params }) => {
      await drainBufferBeforeRead();
      const result = await quizService.getResults(params.quizId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // Ownership is enforced by getResults above. Now reconcile the score sheet from submitted
      // attempts so grades land even for submissions that flushed before the score-cell write was
      // correct, or students added to the sheet later. Only empty cells: opening the results must
      // never replace a grade the teacher corrected by hand. Best-effort.
      try { await quizSubmitFlush?.backfillScoreCellsForQuiz(params.quizId, { onlyEmpty: true }); } catch { /* non-fatal */ }
      return respond(c, quizResultsContract, 200, result.value);
    },

    knowledgeQuizSyncGrades: async (c, { params }) => {
      // Ownership: getResults returns FORBIDDEN for non-owners; reuse it as the guard.
      const owner = await quizService.getResults(params.quizId, c.get("user").sub);
      if (!owner.ok) return sendError(c, owner.error, owner.statusCode);
      await drainBufferBeforeRead();
      const { written, locked } = await quizSubmitFlush!.backfillScoreCellsForQuiz(params.quizId);
      if (locked) return sendError(c, structuredError(MessageCode.SHEET_LOCKED), 423);
      return respond(c, quizSyncGradesContract, 200, { written });
    },

    knowledgeQuizQuestionStats: async (c, { params }) => {
      await drainBufferBeforeRead();
      const result = await quizService.getQuestionStats(params.quizId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizQuestionStatsContract, 200, result.value);
    },

    // ── Per-team availability windows (#52) ───────────────────────────────────
    //
    // AUTHORIZATION lives in `QuizAvailabilityService`, not here. Every id these handlers pass as
    // the *caller* comes from `c.get("user").sub` (the JWT), never from params or body — so a
    // forged assistant/student id in the request cannot change whose permissions are checked.

    knowledgeQuizAvailabilityList: async (c, { params }) => {
      if (!availabilityService) return sendError(c, "Not implemented", 501);
      const result = await availabilityService.listWindows(c.get("user").sub, params.quizId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizAvailabilityListContract, 200, result.value);
    },

    knowledgeQuizAvailabilitySet: async (c, { params, body }) => {
      if (!availabilityService) return sendError(c, "Not implemented", 501);
      const result = await availabilityService.setTeamWindow(
        c.get("user").sub,
        params.quizId,
        params.teamId,
        body,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizAvailabilitySetContract, 200, result.value);
    },

    knowledgeQuizAvailabilityClear: async (c, { params }) => {
      if (!availabilityService) return sendError(c, "Not implemented", 501);
      const result = await availabilityService.clearTeamWindow(c.get("user").sub, params.quizId, params.teamId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizAvailabilityClearContract, 200, { message: "Termin tima obrisan" });
    },

    knowledgeQuizMyAvailability: async (c, { params }) => {
      if (!availabilityService) return sendError(c, "Not implemented", 501);
      // Always the caller's own window: the student id is the JWT subject and the route has no
      // parameter for a student, so there is no way to ask for someone else's.
      const result = await availabilityService.resolveForStudent(params.quizId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, quizMyAvailabilityContract, 200, result.value);
    },
  });

  // POST /knowledge/quizzes/:quizId/start — NOT migrated: student attempt flow, directly
  // consumed by the Android app (`TapizApi.kt:162` `POST knowledge/quizzes/{quizId}/start`).
  r.post("/:quizId/start", authenticate, authorize("student"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.startAttempt(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // GET /knowledge/quizzes/:quizId/my-attempts — NOT migrated: student attempt flow, directly
  // consumed by the Android app (`TapizApi.kt:165` `GET knowledge/quizzes/{quizId}/my-attempts`).
  r.get("/:quizId/my-attempts", authenticate, authorize("student"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.getMyAttempts(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
