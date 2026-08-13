import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IQuizService } from "../src/Domain/services/knowledge/IQuizService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// `knowledgeQuizCreate` carries `requiredFeatures: ["quizzes"]` — `requireFeature` (planGuard.ts)
// reads `c.get("planDefinitionService")`, which the real app wires as global middleware
// (`app.ts`). Same fake/wiring pattern as `materialContracts.test.ts`.
function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "pro", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildApp(quizService: Partial<IQuizService>, planFeatures: string[] = ["quizzes"]) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createQuizRouter } = await import("../src/presentation/routes/knowledge/quizRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/knowledge/quizzes", createQuizRouter(quizService as IQuizService));
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });

const sampleQuizDetail = {
  id: 1,
  title: "Midterm",
  subject_id: 3,
  opensAt: null,
  closesAt: null,
  durationMinutes: null,
  maxAttempts: 1,
  showResultsAfter: "closing" as const,
  showDetailedResults: true,
  status: "draft" as const,
  questionCount: 2,
  drawCount: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  shuffleQuestions: false,
  shuffleOptions: false,
  scoreColumnId: null,
  penaltyPercent: null,
  drawMode: "fixed" as const,
  drawBankId: null,
  drawTagIds: null,
  isPractice: false,
  questionIds: [1, 2],
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const sampleQuizModel = {
  id: 1,
  title: "Midterm",
  subject_id: 3,
  assistant_id: 7,
  opensAt: null,
  closesAt: null,
  durationMinutes: null,
  maxAttempts: 1,
  shuffleQuestions: false,
  shuffleOptions: false,
  showResultsAfter: "closing" as const,
  showDetailedResults: true,
  scoreColumnId: null,
  penaltyPercent: null,
  drawCount: null,
  drawMode: "fixed" as const,
  drawBankId: null,
  drawTagIds: null,
  isPractice: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

// ── knowledgeQuizDetail: authenticate-only (any role), preserves legacy behavior ──

test("knowledgeQuizDetail: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getQuizDetail: async () => ({ ok: true, value: sampleQuizDetail }) });

  const res = await app.request("/knowledge/quizzes/1");

  assert.equal(res.status, 401);
});

test("knowledgeQuizDetail: a student (any authenticated role) gets 200, not 403", async () => {
  const app = await buildApp({ getQuizDetail: async () => ({ ok: true, value: sampleQuizDetail }) });

  const res = await app.request("/knowledge/quizzes/1", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
});

test("knowledgeQuizDetail: an assistant gets a schema-valid detail (nested questionIds) as 200", async () => {
  const app = await buildApp({ getQuizDetail: async () => ({ ok: true, value: sampleQuizDetail }) });

  const res = await app.request("/knowledge/quizzes/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { questionIds: number[] };
  assert.deepEqual(body.questionIds, [1, 2]);
});

// ── knowledgeQuizCreate ────────────────────────────────────────────────────────

test("knowledgeQuizCreate: a student is rejected with 403", async () => {
  const app = await buildApp({ createQuiz: async () => ({ ok: true, value: sampleQuizModel }) });

  const res = await app.request("/knowledge/quizzes/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Midterm", questionIds: [1], opensAt: "2026-01-01T00:00:00.000Z", closesAt: "2026-02-01T00:00:00.000Z" }),
  });

  assert.equal(res.status, 403);
});

test("knowledgeQuizCreate: a schema-valid body returns the raw Quiz model as 201", async () => {
  const app = await buildApp({ createQuiz: async () => ({ ok: true, value: sampleQuizModel }) });

  const res = await app.request("/knowledge/quizzes/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ title: "Midterm", questionIds: [1], opensAt: "2026-01-01T00:00:00.000Z", closesAt: "2026-02-01T00:00:00.000Z" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; assistant_id: number };
  assert.equal(body.id, 1);
  assert.equal(body.assistant_id, 7);
});

// ── knowledgeQuizDelete ────────────────────────────────────────────────────────

test("knowledgeQuizDelete: returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ deleteQuiz: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/quizzes/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Kviz obrisan");
});

// ── knowledgeQuizResults / sync-grades: ownership-via-getResults pattern ──────

test("knowledgeQuizResults: a non-owner is rejected with the FORBIDDEN status from getResults", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getResults: async () => ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN) });

  const res = await app.request("/knowledge/quizzes/1/results", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("knowledgeQuizResults: a schema-valid result (nested submissions/distribution) is returned as 200", async () => {
  const sampleResults = {
    quizId: 1,
    title: "Midterm",
    totalSubmissions: 1,
    avgScore: 5,
    maxPossible: 10,
    distribution: [{ range: "0-5", count: 1 }],
    submissions: [
      {
        attemptId: 1,
        studentId: 9,
        studentName: "Student A",
        indexNumber: "2020/1",
        smer: "IT",
        enrollmentYear: 2020,
        score: 5,
        maxScore: 10,
        submittedAt: "2026-01-01T00:00:00.000Z",
        startedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
  };
  const app = await buildApp({ getResults: async () => ({ ok: true, value: sampleResults }) });

  const res = await app.request("/knowledge/quizzes/1/results", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { submissions: Array<{ studentId: number }> };
  assert.equal(body.submissions[0]?.studentId, 9);
});

test("knowledgeQuizSyncGrades: ownership is enforced via getResults before syncing", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    getResults: async () => ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN),
  });

  const res = await app.request("/knowledge/quizzes/1/sync-grades", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── knowledgeQuizQuestionStats ─────────────────────────────────────────────────

test("knowledgeQuizQuestionStats: a schema-valid stats payload is returned as 200", async () => {
  const sampleStats = {
    quizId: 1,
    totalAttempts: 20,
    minimumResponses: 20,
    questions: [
      {
        questionId: 1,
        questionText: "Q1",
        totalAnswers: 20,
        correctCount: 12,
        incorrectCount: 8,
        correctPercentage: 60,
        difficulty: "medium" as const,
        discrimination: 0.4,
        discriminationLabel: "fair" as const,
        suspectFlag: false,
        quality: {
          status: "healthy" as const,
          confidence: "limited" as const,
          responseCount: 20,
          minimumResponses: 20,
          sufficientData: true,
          reviewCandidate: false,
          signals: [],
        },
        options: [
          {
            optionId: 1,
            optionText: "A",
            isCorrect: true,
            selectionCount: 12,
            selectionPercentage: 60,
            status: "correct_option" as const,
          },
        ],
      },
    ],
  };
  const app = await buildApp({ getQuestionStats: async () => ({ ok: true, value: sampleStats }) });

  const res = await app.request("/knowledge/quizzes/1/question-stats", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { questions: Array<{ questionId: number }> };
  assert.equal(body.questions[0]?.questionId, 1);
});

// ── Legacy routes NOT migrated: still work exactly as before ───────────────────

test("GET /subject/:subjectId (NOT migrated): student gets the hand-rolled filtered/paged shape", async () => {
  const app = await buildApp({
    getQuizzes: async () => ({
      ok: true,
      value: [
        { ...sampleQuizDetail, status: "open" as const },
        { ...sampleQuizDetail, id: 2, status: "draft" as const },
      ],
    }),
  });

  const res = await app.request("/knowledge/quizzes/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }>; total: number };
  // Only the "open"/"closed" quiz is visible to students, draft is filtered out.
  assert.equal(body.total, 1);
  assert.equal(body.data[0]?.id, 1);
});

test("GET /subject/:subjectId (NOT migrated): non-student gets the PageResult shape from getQuizzesPaged", async () => {
  const app = await buildApp({
    getQuizzesPaged: async () => ({
      ok: true,
      value: { data: [sampleQuizDetail], total: 1, page: 1, limit: 10, totalPages: 1 },
    }),
  });

  const res = await app.request("/knowledge/quizzes/subject/3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { total: number };
  assert.equal(body.total, 1);
});

test("POST /:quizId/start (NOT migrated, Android-consumed): a student starting an attempt gets 201", async () => {
  const app = await buildApp({
    startAttempt: async () => ({ ok: true, value: { id: 1, quizId: 1, startedAt: "2026-01-01T00:00:00.000Z" } }),
  });

  const res = await app.request("/knowledge/quizzes/1/start", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 201);
});

test("POST /:quizId/start (NOT migrated): an assistant is rejected with 403", async () => {
  const app = await buildApp({
    startAttempt: async () => ({ ok: true, value: { id: 1, quizId: 1, startedAt: "2026-01-01T00:00:00.000Z" } }),
  });

  const res = await app.request("/knowledge/quizzes/1/start", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("GET /:quizId/my-attempts (NOT migrated, Android-consumed): a student gets their attempts as 200", async () => {
  const app = await buildApp({ getMyAttempts: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/knowledge/quizzes/1/my-attempts", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
});

// ── Client targeting / scope confirmation ──────────────────────────────────────

test("quizContractManifest: every migrated route is typescript-only (no android target)", async () => {
  const { quizContractManifest } = await import("../src/presentation/contracts/knowledge/quizContracts");

  for (const route of quizContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

test("quizContractManifest: contains exactly the 11 migrated operations (start/my-attempts/subject excluded)", async () => {
  const { quizContractManifest } = await import("../src/presentation/contracts/knowledge/quizContracts");

  const operationIds = quizContractManifest.routes.map((r) => r.operationId).sort();
  assert.deepEqual(operationIds, [
    // Per-team availability windows (#52) — covered in knowledgeQuizAvailabilityContracts.test.ts.
    "knowledgeQuizAvailabilityClear",
    "knowledgeQuizAvailabilityList",
    "knowledgeQuizAvailabilitySet",
    "knowledgeQuizCreate",
    "knowledgeQuizDelete",
    "knowledgeQuizDetail",
    "knowledgeQuizMyAvailability",
    "knowledgeQuizQuestionStats",
    "knowledgeQuizResults",
    "knowledgeQuizSyncGrades",
    "knowledgeQuizUpdate",
  ]);
});
