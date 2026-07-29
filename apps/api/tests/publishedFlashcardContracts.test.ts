import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IPublishedFlashcardService } from "../src/Domain/services/flashcard/IPublishedFlashcardService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(service: Partial<IPublishedFlashcardService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createPublishedFlashcardRouter } = await import("../src/Presentation/routes/flashcard/publishedFlashcardRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/published-flashcards", createPublishedFlashcardRouter(service as IPublishedFlashcardService));
  return app;
}

const ASSISTANT_ID = 7;
const STUDENT_ID = 9;
const assistantToken = () => signToken({ sub: ASSISTANT_ID, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: STUDENT_ID, email: "student@example.com", role: "student" });

const sampleSet = {
  id: 1,
  name: "Exam essentials",
  subjectId: 3,
  subjectName: "Algorithms",
  subjectAcademicYear: "2025/2026",
  assistantId: ASSISTANT_ID,
  cardCount: 2,
  publishedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const sampleStudentSet = {
  id: 1,
  name: "Exam essentials",
  subjectId: 3,
  subjectName: "Algorithms",
  subjectAcademicYear: "2025/2026",
  cardCount: 2,
  publishedAt: "2026-01-02T00:00:00.000Z",
};

const sampleCards = [
  { id: 1, setId: 1, question: "What is a stable sort?", answer: "One preserving equal keys' order", position: 0 },
];

// ── publishedFlashcardSetList (assistant) ────────────────────────────────────

test("publishedFlashcardSetList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listMySets: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/published-flashcards/mine");

  assert.equal(res.status, 401);
});

test("publishedFlashcardSetList: a student is rejected with 403", async () => {
  const app = await buildApp({ listMySets: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/published-flashcards/mine", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("publishedFlashcardSetList: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildApp({ listMySets: async () => ({ ok: true, value: [sampleSet] }) });

  const res = await app.request("/published-flashcards/mine", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; publishedAt: string | null }>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.publishedAt, null, "a freshly created set is a draft");
});

test("publishedFlashcardSetList: scopes to the token's assistant, not to any client-supplied id", async () => {
  let received = -1;
  const app = await buildApp({
    listMySets: async (assistantId) => {
      received = assistantId;
      return { ok: true, value: [] };
    },
  });

  // `?assistantId=999` is a foreign id in the query string; it must be ignored entirely.
  const res = await app.request("/published-flashcards/mine?assistantId=999", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(received, ASSISTANT_ID, "the JWT sub must win over anything in the request");
});

// ── publishedFlashcardSetCreate (assistant) ──────────────────────────────────

test("publishedFlashcardSetCreate: a student cannot publish, so is rejected with 403", async () => {
  const app = await buildApp({ publishFromBank: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Mine now", subjectId: 3, questionIds: [1, 2] }),
  });

  assert.equal(res.status, 403);
});

test("publishedFlashcardSetCreate: a schema-valid publish returns the draft set as 201", async () => {
  const app = await buildApp({ publishFromBank: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Exam essentials", subjectId: 3, questionIds: [1, 2] }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; cardCount: number };
  assert.equal(body.cardCount, 2);
});

test("publishedFlashcardSetCreate: an empty questionIds array is rejected with 400", async () => {
  const app = await buildApp({ publishFromBank: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Empty", subjectId: 3, questionIds: [] }),
  });

  assert.equal(res.status, 400);
});

test("publishedFlashcardSetCreate: more than the 200-question cap is rejected with 400", async () => {
  const app = await buildApp({ publishFromBank: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      name: "Too many",
      subjectId: 3,
      questionIds: Array.from({ length: 201 }, (_, i) => i + 1),
    }),
  });

  assert.equal(res.status, 400);
});

test("publishedFlashcardSetCreate: the publishing assistant comes from the token, not the body", async () => {
  let receivedAssistantId = -1;
  const app = await buildApp({
    publishFromBank: async (assistantId) => {
      receivedAssistantId = assistantId;
      return { ok: true, value: sampleSet };
    },
  });

  // A forged `assistantId` in the payload must have nowhere to land: the body schema has no
  // such field, and the handler reads the caller from `c.get("user").sub`.
  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Forged", subjectId: 3, questionIds: [1], assistantId: 999 }),
  });

  assert.equal(res.status, 201);
  assert.equal(receivedAssistantId, ASSISTANT_ID);
});

test("publishedFlashcardSetCreate: a bank the caller does not own surfaces as 403", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    publishFromBank: async () => ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN),
  });

  const res = await app.request("/published-flashcards/bank/5", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Someone else's bank", subjectId: 3, questionIds: [1] }),
  });

  assert.equal(res.status, 403);
});

// ── publishedFlashcardSetCards (assistant) ───────────────────────────────────

test("publishedFlashcardSetCards: the owning assistant gets the cards as 200", async () => {
  const app = await buildApp({ listCardsAsAssistant: async () => ({ ok: true, value: sampleCards }) });

  const res = await app.request("/published-flashcards/1/cards", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ answer: string }>;
  assert.equal(body[0]?.answer, "One preserving equal keys' order");
});

test("publishedFlashcardSetCards: a set owned by another assistant surfaces as 403", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    listCardsAsAssistant: async () => ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN),
  });

  const res = await app.request("/published-flashcards/1/cards", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("publishedFlashcardSetCards: a student cannot use the assistant card route (403)", async () => {
  const app = await buildApp({ listCardsAsAssistant: async () => ({ ok: true, value: sampleCards }) });

  const res = await app.request("/published-flashcards/1/cards", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── publishedFlashcardSetPublish (assistant) ─────────────────────────────────

test("publishedFlashcardSetPublish: publishing returns the set with a publishedAt as 200", async () => {
  const app = await buildApp({
    setPublished: async () => ({ ok: true, value: { ...sampleSet, publishedAt: "2026-01-02T00:00:00.000Z" } }),
  });

  const res = await app.request("/published-flashcards/1/publish", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ published: true }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { publishedAt: string | null };
  assert.equal(body.publishedAt, "2026-01-02T00:00:00.000Z");
});

test("publishedFlashcardSetPublish: unpublishing clears publishedAt, retracting it from students", async () => {
  let receivedPublished: boolean | undefined;
  const app = await buildApp({
    setPublished: async (_assistantId, _setId, published) => {
      receivedPublished = published;
      return { ok: true, value: { ...sampleSet, publishedAt: null } };
    },
  });

  const res = await app.request("/published-flashcards/1/publish", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ published: false }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedPublished, false);
  const body = (await res.json()) as { publishedAt: string | null };
  assert.equal(body.publishedAt, null);
});

test("publishedFlashcardSetPublish: a student cannot publish or retract a set (403)", async () => {
  const app = await buildApp({ setPublished: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/1/publish", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ published: true }),
  });

  assert.equal(res.status, 403);
});

test("publishedFlashcardSetPublish: a non-boolean published flag is rejected with 400", async () => {
  const app = await buildApp({ setPublished: async () => ({ ok: true, value: sampleSet }) });

  const res = await app.request("/published-flashcards/1/publish", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ published: "yes" }),
  });

  assert.equal(res.status, 400);
});

// ── publishedFlashcardSetDelete (assistant) ──────────────────────────────────

test("publishedFlashcardSetDelete: the owning assistant gets 200", async () => {
  const app = await buildApp({ deleteSet: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/published-flashcards/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
});

test("publishedFlashcardSetDelete: a student cannot delete a published set (403)", async () => {
  const app = await buildApp({ deleteSet: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/published-flashcards/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("publishedFlashcardSetDelete: the set id comes from the path and the owner from the token", async () => {
  let received: { assistantId?: number; setId?: number } = {};
  const app = await buildApp({
    deleteSet: async (assistantId, setId) => {
      received = { assistantId, setId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/published-flashcards/42", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { assistantId: ASSISTANT_ID, setId: 42 });
});

// ── studentPublishedFlashcardSetList (student) ───────────────────────────────

test("studentPublishedFlashcardSetList: an enrolled student sees published sets as 200", async () => {
  const app = await buildApp({ listForSubject: async () => ({ ok: true, value: [sampleStudentSet] }) });

  const res = await app.request("/published-flashcards/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; publishedAt: string }>;
  assert.equal(body[0]?.id, 1);
  assert.ok(body[0]?.publishedAt, "a student only ever sees published sets");
});

test("studentPublishedFlashcardSetList: the student view exposes no assistant id", async () => {
  const app = await buildApp({ listForSubject: async () => ({ ok: true, value: [sampleStudentSet] }) });

  const res = await app.request("/published-flashcards/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<Record<string, unknown>>;
  assert.equal("assistantId" in (body[0] ?? {}), false);
});

test("studentPublishedFlashcardSetList: a non-enrolled student surfaces as 403", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ listForSubject: async () => ErrCode(MessageCode.NOT_ENROLLED) });

  const res = await app.request("/published-flashcards/subject/3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentPublishedFlashcardSetList: an assistant is rejected with 403 (student-only route)", async () => {
  const app = await buildApp({ listForSubject: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/published-flashcards/subject/3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentPublishedFlashcardSetList: scopes to the token's student, not a supplied id", async () => {
  let receivedStudentId = -1;
  const app = await buildApp({
    listForSubject: async (studentId) => {
      receivedStudentId = studentId;
      return { ok: true, value: [] };
    },
  });

  const res = await app.request("/published-flashcards/subject/3?studentId=999", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedStudentId, STUDENT_ID);
});

// ── studentPublishedFlashcardCards (student) ─────────────────────────────────

test("studentPublishedFlashcardCards: an enrolled student gets the cards of a published set as 200", async () => {
  const app = await buildApp({ listCardsAsStudent: async () => ({ ok: true, value: sampleCards }) });

  const res = await app.request("/published-flashcards/study/1/cards", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ question: string }>;
  assert.equal(body[0]?.question, "What is a stable sort?");
});

test("studentPublishedFlashcardCards: a draft set is indistinguishable from a missing one (403)", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    listCardsAsStudent: async () => ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN),
  });

  const res = await app.request("/published-flashcards/study/1/cards", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentPublishedFlashcardCards: an assistant is rejected with 403 (student-only route)", async () => {
  const app = await buildApp({ listCardsAsStudent: async () => ({ ok: true, value: sampleCards }) });

  const res = await app.request("/published-flashcards/study/1/cards", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentPublishedFlashcardCards: the reading student comes from the token", async () => {
  let received: { studentId?: number; setId?: number } = {};
  const app = await buildApp({
    listCardsAsStudent: async (studentId, setId) => {
      received = { studentId, setId };
      return { ok: true, value: [] };
    },
  });

  const res = await app.request("/published-flashcards/study/8/cards", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { studentId: STUDENT_ID, setId: 8 });
});

// ── Manifest shape: role split and path ordering ─────────────────────────────

test("publishedFlashcardContractManifest: literal paths are registered before the /:id ones", async () => {
  const { publishedFlashcardContractManifest } = await import("../src/Presentation/contracts/flashcard/publishedFlashcardContracts");

  const paths = publishedFlashcardContractManifest.routes.map((r) => r.path);
  // Hono matches in registration order, so a `/:id`-shaped route registered before `/mine`
  // would swallow it. Pin the boundary: no `/:id`-prefixed path may precede a literal one.
  const firstParamFirstSegment = paths.findIndex((p) => p.split("/")[1]?.startsWith(":"));
  const lastLiteralFirstSegment = paths.reduce(
    (acc, p, i) => (p.split("/")[1]?.startsWith(":") ? acc : i),
    -1,
  );

  assert.ok(firstParamFirstSegment >= 0, "expected at least one /:id-shaped route");
  assert.ok(
    lastLiteralFirstSegment < firstParamFirstSegment,
    `literal paths must all precede /:id-shaped ones, got order: ${paths.join(", ")}`,
  );
});

test("publishedFlashcardContractManifest: GET /mine resolves to the list route, not to /:id", async () => {
  // The behavioural counterpart to the ordering assertion above: if `/:id` were registered
  // first, this would 400 on "mine" failing the numeric id coercion instead of returning 200.
  const app = await buildApp({ listMySets: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/published-flashcards/mine", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

test("publishedFlashcardContractManifest: mutating routes are assistant-only, browse routes student-only", async () => {
  const { publishedFlashcardContractManifest } = await import("../src/Presentation/contracts/flashcard/publishedFlashcardContracts");

  const byId = new Map(publishedFlashcardContractManifest.routes.map((r) => [r.operationId, r]));

  // A student must not be able to reach any mutation, and this is why: the routing table,
  // not a service branch, is what stops them.
  for (const op of ["publishedFlashcardSetCreate", "publishedFlashcardSetPublish", "publishedFlashcardSetDelete"]) {
    assert.deepEqual(byId.get(op)?.security, { type: "bearer", roles: ["assistant"] }, op);
  }
  // An assistant must not be able to reach a student browse route.
  for (const op of ["studentPublishedFlashcardSetList", "studentPublishedFlashcardCards"]) {
    assert.deepEqual(byId.get(op)?.security, { type: "bearer", roles: ["student"] }, op);
  }
});

test("publishedFlashcardContractManifest: no route is dual-role, so there is no owner-kind branch", async () => {
  const { publishedFlashcardContractManifest } = await import("../src/Presentation/contracts/flashcard/publishedFlashcardContracts");

  for (const route of publishedFlashcardContractManifest.routes) {
    assert.equal(route.security?.roles?.length, 1, `${route.operationId} must be single-role`);
    assert.deepEqual(route.clientTargets, ["typescript"], `${route.operationId}: no Android consumer`);
  }
});
