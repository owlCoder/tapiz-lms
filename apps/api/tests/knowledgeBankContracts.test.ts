import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IQuestionBankService } from "../src/Domain/services/knowledge/IQuestionBankService";
import type { IQuestionTagService } from "../src/Domain/services/knowledge/IQuestionTagService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// `knowledgeBankCreate`/`knowledgeBankImport` carry `requiredFeatures: ["quizzes"]` —
// `requireFeature` (planGuard.ts) reads `c.get("planDefinitionService")`, which the real app
// wires as global middleware (`app.ts`). Same fake/wiring pattern as `materialContracts.test.ts`.
function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "pro", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildApp(
  bankService: Partial<IQuestionBankService>,
  tagService?: Partial<IQuestionTagService>,
  planFeatures: string[] = ["quizzes"],
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createBankRouter } = await import("../src/Presentation/routes/knowledge/bankRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route(
    "/knowledge/banks",
    createBankRouter(bankService as IQuestionBankService, tagService as IQuestionTagService | undefined),
  );
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });

const sampleBank = {
  id: 1,
  name: "Bank 1",
  subject_id: 3,
  assistant_id: 7,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const sampleBankDetail = {
  id: 1,
  name: "Bank 1",
  subject_id: 3,
  questionCount: 1,
  isLinked: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  questions: [
    {
      id: 1,
      text: "What is 2+2?",
      type: "single" as const,
      points: 1,
      position: 0,
      explanation: null,
      options: [{ id: 1, text: "4", position: 0, is_correct: true }],
    },
  ],
};

const sampleTag = { id: 1, bank_id: 1, name: "easy", color: "#6366f1" };

test("knowledgeBanksBySubject: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getBanksPaged: async () => ({ ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } }),
  });

  const res = await app.request("/knowledge/banks/subject/3");

  assert.equal(res.status, 401);
});

test("knowledgeBanksBySubject: a student is rejected with 403", async () => {
  const app = await buildApp({
    getBanksPaged: async () => ({ ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } }),
  });

  const res = await app.request("/knowledge/banks/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("knowledgeBanksBySubject: an assistant gets a schema-valid paged list as 200", async () => {
  const app = await buildApp({
    getBanksPaged: async () => ({
      ok: true,
      value: { data: [{ id: 1, name: "Bank 1", subject_id: 3, questionCount: 2, isLinked: false, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }], total: 1, page: 1, limit: 10, totalPages: 1 },
    }),
  });

  const res = await app.request("/knowledge/banks/subject/3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { total: number };
  assert.equal(body.total, 1);
});

test("knowledgeBankCreate: an invalid subjectId param is rejected with 400", async () => {
  const app = await buildApp({ createBank: async () => ({ ok: true, value: sampleBank }) });

  const res = await app.request("/knowledge/banks/subject/not-a-number", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "New bank" }),
  });

  assert.equal(res.status, 400);
});

test("knowledgeBankCreate: a schema-valid body returns the raw QuestionBank model as 201", async () => {
  const app = await buildApp({ createBank: async () => ({ ok: true, value: sampleBank }) });

  const res = await app.request("/knowledge/banks/subject/3", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "New bank" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; assistant_id: number };
  assert.equal(body.id, 1);
  assert.equal(body.assistant_id, 7);
});

test("knowledgeBankDetail: a not-found bank surfaces as the declared 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getBankDetail: async () => ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND) });

  const res = await app.request("/knowledge/banks/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

test("knowledgeBankDetail: a schema-valid detail (nested questions/options) is returned as 200", async () => {
  const app = await buildApp({ getBankDetail: async () => ({ ok: true, value: sampleBankDetail }) });

  const res = await app.request("/knowledge/banks/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { questions: Array<{ options: Array<{ is_correct: boolean }> }> };
  assert.equal(body.questions[0]?.options[0]?.is_correct, true);
});

test("knowledgeBankDetail: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getBankDetail: async () => ({ ok: true, value: { ...sampleBankDetail, questionCount: "two" as never } }),
  });

  const res = await app.request("/knowledge/banks/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("knowledgeBankQuestionUpdate: combined bankId+questionId params both validate from one parseParams call", async () => {
  let received: { bankId?: number; questionId?: number } = {};
  const app = await buildApp({
    updateQuestion: async (_userId, bankId, questionId) => {
      received = { bankId, questionId };
      return { ok: true, value: sampleBankDetail.questions[0]! };
    },
  });

  const res = await app.request("/knowledge/banks/1/questions/2", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ text: "Updated?" }),
  });

  assert.equal(res.status, 200);
  assert.equal(received.bankId, 1);
  assert.equal(received.questionId, 2);
});

test("knowledgeBankQuestionDelete: combined params route returns the preserved Serbian message", async () => {
  const app = await buildApp({ deleteQuestion: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/banks/1/questions/2", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Pitanje obrisano");
});

test("knowledgeBankDelete: returns the preserved Serbian message as 200", async () => {
  const app = await buildApp({ deleteBank: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/banks/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Banka pitanja obrisana");
});

test("knowledgeBankImport: a schema-valid import returns the result as 201", async () => {
  const app = await buildApp({
    importBank: async () => ({ ok: true, value: { id: 1, name: "Imported", questionCount: 1 } }),
  });

  const res = await app.request("/knowledge/banks/subject/3/import", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      name: "Imported",
      questions: [{ text: "Q1", points: 1, options: [{ text: "A", is_correct: true }, { text: "B", is_correct: false }] }],
    }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { questionCount: number };
  assert.equal(body.questionCount, 1);
});

// ── Tag routes: conditional mounting (only when tagService is provided) ───────

test("knowledgeBankTagsList: when no tagService is supplied, the route does not exist (404)", async () => {
  const app = await buildApp({ getBankDetail: async () => ({ ok: true, value: sampleBankDetail }) }, undefined);

  const res = await app.request("/knowledge/banks/1/tags", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

test("knowledgeBankTagsList: when tagService is supplied, returns the QuestionTag list as 200", async () => {
  const app = await buildApp(
    {},
    { listTags: async () => ({ ok: true, value: [sampleTag] }) },
  );

  const res = await app.request("/knowledge/banks/1/tags", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("knowledgeBankTagCreate: when tagService is supplied, returns the created QuestionTag as 201", async () => {
  const app = await buildApp(
    {},
    { createTag: async () => ({ ok: true, value: sampleTag }) },
  );

  const res = await app.request("/knowledge/banks/1/tags", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "easy" }),
  });

  assert.equal(res.status, 201);
});

test("knowledgeBankDrawByDistribution: when no tagService is supplied, the route does not exist (404)", async () => {
  const app = await buildApp({}, undefined);

  const res = await app.request("/knowledge/banks/1/draw-by-distribution", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ distribution: [] }),
  });

  assert.equal(res.status, 404);
});

// ── Client targeting: no android consumer for this domain ─────────────────────

test("bankContractManifest: every route is typescript-only (no android target — no Android quiz-bank consumer found)", async () => {
  const { bankContractManifest } = await import("../src/Presentation/contracts/knowledge/bankContracts");

  for (const route of bankContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

test("bankContractManifest: every route is assistant-only", async () => {
  const { bankContractManifest } = await import("../src/Presentation/contracts/knowledge/bankContracts");

  for (const route of bankContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["assistant"] });
  }
});
