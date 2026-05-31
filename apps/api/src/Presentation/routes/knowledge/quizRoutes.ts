import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import type { IQuizService } from "../../../Domain/services/knowledge/IQuizService";
import {
  createQuizBodySchema,
  quizIdParamSchema,
  updateQuizBodySchema,
} from "../../schemas/knowledge/quizSchemas";
import { pageQuerySchema, subjectIdParamSchema } from "../../schemas/knowledge/bankSchemas";

export function createQuizRouter(quizService: IQuizService): Hono {
  const r = new Hono();

  // GET /knowledge/quizzes/subject/:subjectId
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const user = c.get("user");
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { page, limit } = parseQuery(c, pageQuerySchema);

    if (user.role === "student") {
      const result = await quizService.getQuizzes(subjectId);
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

    const result = await quizService.getQuizzesPaged(subjectId, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    return c.json(result.value);
  });

  // GET /knowledge/quizzes/:quizId
  r.get("/:quizId", authenticate, async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.getQuizDetail(quizId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/quizzes/subject/:subjectId
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("quizzes"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, createQuizBodySchema);

    const result = await quizService.createQuiz(c.get("user").sub, subjectId, {
      ...body,
      scoreColumnId: body.scoreColumnId ?? undefined,
      penaltyPercent: body.penaltyPercent ?? undefined,
      drawCount: body.drawCount ?? undefined,
      showDetailedResults: body.showDetailedResults ?? undefined,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // PATCH /knowledge/quizzes/:quizId
  r.patch("/:quizId", authenticate, authorize("assistant"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const body = await parseBody(c, updateQuizBodySchema);

    const result = await quizService.updateQuiz(c.get("user").sub, quizId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // DELETE /knowledge/quizzes/:quizId
  r.delete("/:quizId", authenticate, authorize("assistant"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);

    const result = await quizService.deleteQuiz(c.get("user").sub, quizId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Kviz obrisan" });
  });

  // GET /knowledge/quizzes/:quizId/results
  r.get("/:quizId/results", authenticate, authorize("assistant"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.getResults(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /knowledge/quizzes/:quizId/question-stats
  r.get("/:quizId/question-stats", authenticate, authorize("assistant"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.getQuestionStats(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /knowledge/quizzes/:quizId/start
  r.post("/:quizId/start", authenticate, authorize("student"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.startAttempt(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // GET /knowledge/quizzes/:quizId/my-attempts
  r.get("/:quizId/my-attempts", authenticate, authorize("student"), async (c) => {
    const { quizId } = parseParams(c, quizIdParamSchema);
    const result = await quizService.getMyAttempts(quizId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
