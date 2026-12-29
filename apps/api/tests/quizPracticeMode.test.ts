import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "./testLifecycle";
import type { CreateQuizDto, UpdateQuizDto } from "../src/Domain/dto/knowledge/QuizDto";

process.env.JWT_SECRET = "test-secret";
process.env.CACHE_PREFIX = `test:quiz-practice-mode:${randomUUID()}`;

/**
 * Practice mode (#42): ungraded self-study quizzes with unlimited retries. Two independent
 * enforcement points, both covered here:
 *   1. QuizCrudService clears `scoreColumnId` so no grade is ever synced.
 *   2. QuizAttemptStartService skips the `maxAttempts` guard.
 */

const OWNER_ID = 7;
const QUIZ_ID = 1;

async function buildCrudService(captured: { create?: CreateQuizDto; update?: UpdateQuizDto }) {
  const { QuizCrudService } = await import("../src/Application/services/knowledge/QuizCrudService");
  return new QuizCrudService(
    {
      isOwner: async () => ({ ok: true, value: true }),
      findById: async () => ({ ok: true, value: { status: "draft", drawMode: "fixed" } }),
      findQuizQuestionsWithOptions: async () => ({ ok: true, value: [{ id: 1, options: [] }] }),
    } as never,
    {
      create: async (_a: number, _s: number, dto: CreateQuizDto) => {
        captured.create = dto;
        return { ok: true, value: {} };
      },
      update: async (_id: number, _a: number, dto: UpdateQuizDto) => {
        captured.update = dto;
        return { ok: true, value: {} };
      },
    } as never,
    { isOwner: async () => ({ ok: true, value: true }) } as never,
    { findColumnById: async () => ({ ok: true, value: { sheet: { subject: { id: 3 } } } }) } as never,
    { findBankIdsByQuestionIds: async () => ({ ok: true, value: [1] }) },
    { ensure: async () => ({ ok: true, value: undefined }) } as never,
  );
}

test("createQuiz: a practice quiz is never linked to a score column", async () => {
  const captured: { create?: CreateQuizDto } = {};
  const service = await buildCrudService(captured);

  await service.createQuiz(OWNER_ID, 3, {
    title: "Practice set",
    opensAt: "2026-01-01T00:00:00.000Z",
    closesAt: "2026-02-01T00:00:00.000Z",
    isPractice: true,
    scoreColumnId: 42,
    questionIds: [1, 2],
  });

  assert.equal(captured.create?.scoreColumnId, undefined);
});

test("createQuiz: a normal quiz keeps its score column", async () => {
  const captured: { create?: CreateQuizDto } = {};
  const service = await buildCrudService(captured);

  await service.createQuiz(OWNER_ID, 3, {
    title: "Midterm",
    opensAt: "2026-01-01T00:00:00.000Z",
    closesAt: "2026-02-01T00:00:00.000Z",
    scoreColumnId: 42,
    questionIds: [1, 2],
  });

  assert.equal(captured.create?.scoreColumnId, 42);
});

test("updateQuiz: switching to practice clears an existing score column link", async () => {
  // The patch never mentions scoreColumnId — without the explicit clear the column stays
  // attached and the submit buffer keeps writing grades for every practice retry.
  const captured: { update?: UpdateQuizDto } = {};
  const service = await buildCrudService(captured);

  await service.updateQuiz(OWNER_ID, QUIZ_ID, { isPractice: true });

  assert.equal(captured.update?.scoreColumnId, null);
});

test("updateQuiz: an unrelated patch leaves the score column untouched", async () => {
  const captured: { update?: UpdateQuizDto } = {};
  const service = await buildCrudService(captured);

  await service.updateQuiz(OWNER_ID, QUIZ_ID, { title: "Renamed" });

  assert.equal("scoreColumnId" in (captured.update ?? {}), false);
});

// ── Attempt cap ──────────────────────────────────────────────────────────────

function buildStartService(quiz: Record<string, unknown>, attemptCount: number) {
  return {
    quizReadRepo: {
      findById: async () => ({ ok: true, value: quiz }),
      findQuizQuestionsWithOptions: async () => ({ ok: true, value: [{ id: 1, options: [] }] }),
    },
    quizAttemptRepo: {
      countAttempts: async () => ({ ok: true, value: attemptCount }),
      findActiveAttempt: async () => ({ ok: true, value: null }),
      createAttempt: async () => ({
        ok: true,
        value: { id: 99, startedAt: new Date(), questionOrder: [], optionOrders: {}, draftAnswers: {} },
      }),
    },
    questionRepo: { findQuestionsByIds: async () => ({ ok: true, value: [] }) },
  };
}

const baseQuiz = {
  id: QUIZ_ID,
  title: "Quiz",
  status: "open",
  maxAttempts: 1,
  durationMinutes: null,
  shuffleQuestions: false,
  shuffleOptions: false,
  drawMode: "fixed",
  drawCount: null,
  scoreColumnId: null,
};
let nextQuizId = 900_000;

test("startAttempt: a graded quiz past maxAttempts is refused", async () => {
  const { QuizAttemptStartService } = await import("../src/Application/services/knowledge/QuizAttemptStartService");
  const quizId = nextQuizId++;
  const deps = buildStartService({ ...baseQuiz, id: quizId, isPractice: false }, 1);
  const service = new QuizAttemptStartService(
    deps.quizReadRepo as never, deps.quizAttemptRepo as never, deps.questionRepo as never,
    { isStudentEnrolled: async () => ({ ok: true, value: true }) } as never,
  );

  const result = await service.startAttempt(quizId, 9);

  assert.equal(result.ok, false);
});

test("startAttempt: a practice quiz allows retries past maxAttempts", async () => {
  const { QuizAttemptStartService } = await import("../src/Application/services/knowledge/QuizAttemptStartService");
  const quizId = nextQuizId++;
  const deps = buildStartService({ ...baseQuiz, id: quizId, isPractice: true }, 25);
  const service = new QuizAttemptStartService(
    deps.quizReadRepo as never, deps.quizAttemptRepo as never, deps.questionRepo as never,
    { isStudentEnrolled: async () => ({ ok: true, value: true }) } as never,
  );

  const result = await service.startAttempt(quizId, 9);

  assert.equal(result.ok, true);
});

test("startAttempt: a quiz with no questions is refused before an attempt is created", async () => {
  const { QuizAttemptStartService } = await import("../src/Application/services/knowledge/QuizAttemptStartService");
  const quizId = nextQuizId++;
  const deps = buildStartService({ ...baseQuiz, id: quizId, isPractice: false }, 0);
  deps.quizReadRepo.findQuizQuestionsWithOptions = async () => ({ ok: true, value: [] });
  let created = 0;
  const create = deps.quizAttemptRepo.createAttempt;
  deps.quizAttemptRepo.createAttempt = async () => { created += 1; return create(); };
  const service = new QuizAttemptStartService(
    deps.quizReadRepo as never, deps.quizAttemptRepo as never, deps.questionRepo as never,
    { isStudentEnrolled: async () => ({ ok: true, value: true }) } as never,
  );

  const result = await service.startAttempt(quizId, 9);

  assert.equal(result.ok, false);
  assert.equal(created, 0);
});
