import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IQuizService } from "../src/Domain/services/knowledge/IQuizService";
import type { IQuizAvailabilityService } from "../src/Domain/services/knowledge/IQuizAvailabilityService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";
import type { IQuizReadRepository } from "../src/Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type {
  IQuizTeamWindowRepository,
  ResolvedTeamWindow,
} from "../src/Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import type { QuizDetailDto } from "../src/Domain/dto/knowledge/QuizDto";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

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
  availabilityService: Partial<IQuizAvailabilityService>,
  quizService: Partial<IQuizService> = {},
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createQuizRouter } = await import("../src/presentation/routes/knowledge/quizRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(["quizzes"]));
    await next();
  });
  app.route(
    "/knowledge/quizzes",
    createQuizRouter(quizService as IQuizService, availabilityService as IQuizAvailabilityService),
  );
  return app;
}

const ASSISTANT_ID = 7;
const STUDENT_ID = 9;
const assistantToken = () => signToken({ sub: ASSISTANT_ID, email: "assistant@example.com", role: "assistant" });
const studentToken = () => signToken({ sub: STUDENT_ID, email: "student@example.com", role: "student" });
const otherAssistantToken = () => signToken({ sub: 999, email: "intruder@example.com", role: "assistant" });

const sampleWindow = {
  teamId: 4,
  teamName: "Lab group A",
  opensAt: "2026-03-01T09:00:00.000Z",
  closesAt: "2026-03-01T11:00:00.000Z",
  updatedAt: "2026-02-01T00:00:00.000Z",
};

// ── knowledgeQuizAvailabilityList ─────────────────────────────────────────────

test("knowledgeQuizAvailabilityList: returns the global window alongside the team overrides as 200", async () => {
  const app = await buildApp({
    listWindows: async () => ({
      ok: true,
      value: {
        quizId: 1,
        globalOpensAt: "2026-03-01T08:00:00.000Z",
        globalClosesAt: "2026-03-01T10:00:00.000Z",
        overrides: [sampleWindow],
      },
    }),
  });

  const res = await app.request("/knowledge/quizzes/1/availability", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    globalOpensAt: string;
    overrides: Array<{ teamId: number; teamName: string }>;
  };
  // The global window travels with the list on purpose — the UI shows what an override replaces.
  assert.equal(body.globalOpensAt, "2026-03-01T08:00:00.000Z");
  assert.equal(body.overrides[0]?.teamId, 4);
  assert.equal(body.overrides[0]?.teamName, "Lab group A");
});

test("knowledgeQuizAvailabilityList: a student is rejected with 403", async () => {
  const app = await buildApp({
    listWindows: async () => ({ ok: true, value: { quizId: 1, globalOpensAt: null, globalClosesAt: null, overrides: [] } }),
  });

  const res = await app.request("/knowledge/quizzes/1/availability", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("knowledgeQuizAvailabilityList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    listWindows: async () => ({ ok: true, value: { quizId: 1, globalOpensAt: null, globalClosesAt: null, overrides: [] } }),
  });

  const res = await app.request("/knowledge/quizzes/1/availability");

  assert.equal(res.status, 401);
});

test("knowledgeQuizAvailabilityList: the assistant id checked is the JWT subject, not anything in the request", async () => {
  let seenAssistantId: number | null = null;
  const app = await buildApp({
    listWindows: async (assistantId) => {
      seenAssistantId = assistantId;
      return { ok: true, value: { quizId: 1, globalOpensAt: null, globalClosesAt: null, overrides: [] } };
    },
  });

  // A forged `assistantId` in the query string must be ignored entirely.
  const res = await app.request("/knowledge/quizzes/1/availability?assistantId=1234", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(seenAssistantId, ASSISTANT_ID);
});

// ── knowledgeQuizAvailabilitySet ──────────────────────────────────────────────

test("knowledgeQuizAvailabilitySet: a valid window is stored and returned as 200", async () => {
  const app = await buildApp({ setTeamWindow: async () => ({ ok: true, value: sampleWindow }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: "2026-03-01T09:00:00.000Z", closesAt: "2026-03-01T11:00:00.000Z" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { teamId: number; opensAt: string };
  assert.equal(body.teamId, 4);
  assert.equal(body.opensAt, "2026-03-01T09:00:00.000Z");
});

test("knowledgeQuizAvailabilitySet: an assistant who does not own the quiz is rejected with 403", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    // The real service returns this whenever `isOwner` is false — a foreign assistant id here.
    setTeamWindow: async () => ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN),
  });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${otherAssistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: null, closesAt: null }),
  });

  assert.equal(res.status, 403);
});

test("knowledgeQuizAvailabilitySet: a student is rejected with 403", async () => {
  const app = await buildApp({ setTeamWindow: async () => ({ ok: true, value: sampleWindow }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: null, closesAt: null }),
  });

  assert.equal(res.status, 403);
});

test("knowledgeQuizAvailabilitySet: a body missing closesAt is rejected with 400 (both bounds required)", async () => {
  const app = await buildApp({ setTeamWindow: async () => ({ ok: true, value: sampleWindow }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: "2026-03-01T09:00:00.000Z" }),
  });

  assert.equal(res.status, 400);
});

test("knowledgeQuizAvailabilitySet: a local-offset timestamp is accepted, not just UTC 'Z'", async () => {
  // The web client sends `localDatetimeToIso` output, which carries a local offset rather than Z.
  // Plain `z.string().datetime()` would reject it and 400 every save from a non-UTC browser.
  const app = await buildApp({ setTeamWindow: async () => ({ ok: true, value: sampleWindow }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: "2026-03-01T09:00:00+01:00", closesAt: "2026-03-01T11:00:00+01:00" }),
  });

  assert.equal(res.status, 200);
});

test("knowledgeQuizAvailabilitySet: a non-timestamp string is still rejected with 400", async () => {
  const app = await buildApp({ setTeamWindow: async () => ({ ok: true, value: sampleWindow }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ opensAt: "tomorrow morning", closesAt: null }),
  });

  assert.equal(res.status, 400);
});

test("knowledgeQuizAvailabilitySet: the assistant id passed to the service is the JWT subject", async () => {
  let seen: { assistantId: number; quizId: number; teamId: number } | null = null;
  const app = await buildApp({
    setTeamWindow: async (assistantId, quizId, teamId) => {
      seen = { assistantId, quizId, teamId };
      return { ok: true, value: sampleWindow };
    },
  });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    // A forged `assistantId` in the BODY must never become the caller identity.
    body: JSON.stringify({ opensAt: null, closesAt: null, assistantId: 4242 }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, { assistantId: ASSISTANT_ID, quizId: 1, teamId: 4 });
});

// ── knowledgeQuizAvailabilityClear ────────────────────────────────────────────

test("knowledgeQuizAvailabilityClear: removing an override returns 200", async () => {
  const app = await buildApp({ clearTeamWindow: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Termin tima obrisan");
});

test("knowledgeQuizAvailabilityClear: a team with no override surfaces as 404", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ clearTeamWindow: async () => ErrCode(MessageCode.TEAM_NOT_FOUND) });

  const res = await app.request("/knowledge/quizzes/1/availability/team/4", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

// ── knowledgeQuizMyAvailability ───────────────────────────────────────────────

test("knowledgeQuizMyAvailability: a student gets their own effective window as 200", async () => {
  const app = await buildApp({
    resolveForStudent: async () => ({
      ok: true,
      value: {
        quizId: 1,
        opensAt: "2026-03-01T09:00:00.000Z",
        closesAt: "2026-03-01T11:00:00.000Z",
        source: "team" as const,
        teamId: 4,
        teamName: "Lab group A",
      },
    }),
  });

  const res = await app.request("/knowledge/quizzes/1/my-availability", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { source: string; teamName: string };
  assert.equal(body.source, "team");
  assert.equal(body.teamName, "Lab group A");
});

test("knowledgeQuizMyAvailability: the student id resolved is the JWT subject, never a forged one", async () => {
  let seenStudentId: number | null = null;
  const app = await buildApp({
    resolveForStudent: async (_quizId, studentId) => {
      seenStudentId = studentId;
      return { ok: true, value: { quizId: 1, opensAt: null, closesAt: null, source: "global" as const, teamId: null, teamName: null } };
    },
  });

  const res = await app.request("/knowledge/quizzes/1/my-availability?studentId=1234", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(seenStudentId, STUDENT_ID);
});

test("knowledgeQuizMyAvailability: an assistant is rejected with 403 (student-only surface)", async () => {
  const app = await buildApp({
    resolveForStudent: async () => ({
      ok: true,
      value: { quizId: 1, opensAt: null, closesAt: null, source: "global" as const, teamId: null, teamName: null },
    }),
  });

  const res = await app.request("/knowledge/quizzes/1/my-availability", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── Route ordering (pinned; Hono matches in registration order) ────────────────

test("route ordering: /:quizId/my-availability is not swallowed by /:quizId/availability", async () => {
  // If the two literals were ever collapsed or reordered such that one shadowed the other, the
  // student route would hit the assistant handler and 403 instead of 200.
  let listCalled = false;
  const app = await buildApp({
    listWindows: async () => {
      listCalled = true;
      return { ok: true, value: { quizId: 1, globalOpensAt: null, globalClosesAt: null, overrides: [] } };
    },
    resolveForStudent: async () => ({
      ok: true,
      value: { quizId: 1, opensAt: null, closesAt: null, source: "global" as const, teamId: null, teamName: null },
    }),
  });

  const res = await app.request("/knowledge/quizzes/1/my-availability", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(listCalled, false);
});

test("route ordering: GET /:quizId still resolves to the detail route, not an availability route", async () => {
  let detailCalled = false;
  const app = await buildApp(
    { listWindows: async () => ({ ok: true, value: { quizId: 1, globalOpensAt: null, globalClosesAt: null, overrides: [] } }) },
    {
      getQuizDetail: async () => {
        detailCalled = true;
        return {
          ok: true,
          value: {
            id: 1, title: "Midterm", subject_id: 3, opensAt: null, closesAt: null,
            durationMinutes: null, maxAttempts: 1, showResultsAfter: "closing" as const,
            showDetailedResults: true, status: "draft" as const, questionCount: 0,
            drawCount: null, createdAt: "2026-01-01T00:00:00.000Z" as unknown as Date,
            shuffleQuestions: false, shuffleOptions: false, scoreColumnId: null,
            penaltyPercent: null, drawMode: "fixed" as const, drawBankId: null, drawTagIds: null,
            isPractice: false, questionIds: [], updatedAt: "2026-01-01T00:00:00.000Z" as unknown as Date,
          },
        };
      },
    },
  );

  const res = await app.request("/knowledge/quizzes/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(detailCalled, true);
});

test("quizContractManifest: the four availability routes are typescript-only (not exposed to Android)", async () => {
  const { quizContractManifest } = await import("../src/presentation/contracts/knowledge/quizContracts");

  const availability = quizContractManifest.routes.filter((r) => r.operationId.startsWith("knowledgeQuizAvailability") || r.operationId === "knowledgeQuizMyAvailability");
  assert.equal(availability.length, 4);
  for (const route of availability) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

// ── QuizAvailabilityService: the precedence rule itself ───────────────────────

function quizDetail(opensAt: Date | null, closesAt: Date | null): QuizDetailDto {
  return {
    id: 1, title: "Midterm", subject_id: 3, opensAt, closesAt,
    durationMinutes: null, maxAttempts: 1, showResultsAfter: "closing",
    showDetailedResults: true, status: "open", questionCount: 1, drawCount: null,
    drawMode: "fixed", isPractice: false, createdAt: new Date("2026-01-01T00:00:00.000Z"),
    shuffleQuestions: false, shuffleOptions: false, scoreColumnId: null, penaltyPercent: null,
    drawBankId: null, drawTagIds: null, questionIds: [1], updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  };
}

function fakeQuizReadRepo(quiz: QuizDetailDto | null, owner = true): IQuizReadRepository {
  return {
    findBySubject: async () => ({ ok: true, value: [] }),
    findBySubjectPaged: async () => ({ ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } }),
    findById: async () => ({ ok: true, value: quiz }),
    isOwner: async () => ({ ok: true, value: owner }),
    findQuizQuestionsWithOptions: async () => ({ ok: true, value: [] }),
  };
}

function fakeWindowRepo(override: ResolvedTeamWindow | null): IQuizTeamWindowRepository {
  return {
    listByQuiz: async () => ({ ok: true, value: [] }),
    upsert: async () => ({ ok: true, value: sampleWindow as never }),
    remove: async () => ({ ok: true, value: true }),
    teamBelongsToQuizSubject: async () => ({ ok: true, value: true }),
    findForStudent: async () => ({ ok: true, value: override }),
  };
}

const GLOBAL_OPEN = new Date("2026-03-01T08:00:00.000Z");
const GLOBAL_CLOSE = new Date("2026-03-01T10:00:00.000Z");
const TEAM_OPEN = new Date("2026-03-01T14:00:00.000Z");
const TEAM_CLOSE = new Date("2026-03-01T16:00:00.000Z");

async function makeService(override: ResolvedTeamWindow | null, quiz = quizDetail(GLOBAL_OPEN, GLOBAL_CLOSE)) {
  const { QuizAvailabilityService } = await import("../src/Application/services/knowledge/QuizAvailabilityService");
  return new QuizAvailabilityService(fakeQuizReadRepo(quiz), fakeWindowRepo(override));
}

test("precedence: a student with NO override gets the quiz's global window", async () => {
  const svc = await makeService(null);

  const result = await svc.resolveForStudent(1, STUDENT_ID);

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.source, "global");
  assert.deepEqual(result.ok && result.value.opensAt, GLOBAL_OPEN);
  assert.deepEqual(result.ok && result.value.closesAt, GLOBAL_CLOSE);
});

test("precedence: a team override REPLACES the global window wholesale", async () => {
  const svc = await makeService({ teamId: 4, teamName: "Lab group A", opensAt: TEAM_OPEN, closesAt: TEAM_CLOSE });

  const result = await svc.resolveForStudent(1, STUDENT_ID);

  assert.equal(result.ok && result.value.source, "team");
  assert.deepEqual(result.ok && result.value.opensAt, TEAM_OPEN);
  assert.deepEqual(result.ok && result.value.closesAt, TEAM_CLOSE);
  assert.equal(result.ok && result.value.teamId, 4);
});

test("precedence: an override with a null bound does NOT inherit that bound from the global window", async () => {
  // This is the anti-Moodle assertion: no field-by-field merge. A null bound in the override means
  // open-ended, not "fall back to the quiz's value".
  const svc = await makeService({ teamId: 4, teamName: "Lab group A", opensAt: TEAM_OPEN, closesAt: null });

  const result = await svc.resolveForStudent(1, STUDENT_ID);

  assert.equal(result.ok && result.value.source, "team");
  assert.equal(result.ok && result.value.closesAt, null);
});

test("precedence: an override with BOTH bounds null means unrestricted for that team, not global", async () => {
  const svc = await makeService({ teamId: 4, teamName: "Lab group A", opensAt: null, closesAt: null });

  const result = await svc.resolveForStudent(1, STUDENT_ID);

  // The branch keys off the ROW existing, not the timestamps being set.
  assert.equal(result.ok && result.value.source, "team");
  assert.equal(result.ok && result.value.opensAt, null);
  assert.equal(result.ok && result.value.closesAt, null);
});

test("boundary: exactly at opensAt is OPEN (inclusive lower bound)", async () => {
  const svc = await makeService(null);

  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date(GLOBAL_OPEN));

  assert.equal(result.ok && result.value, true);
});

test("boundary: one millisecond before opensAt is CLOSED", async () => {
  const svc = await makeService(null);

  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date(GLOBAL_OPEN.getTime() - 1));

  assert.equal(result.ok && result.value, false);
});

test("boundary: exactly at closesAt is OPEN (inclusive upper bound)", async () => {
  const svc = await makeService(null);

  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date(GLOBAL_CLOSE));

  assert.equal(result.ok && result.value, true);
});

test("boundary: one millisecond after closesAt is CLOSED", async () => {
  const svc = await makeService(null);

  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date(GLOBAL_CLOSE.getTime() + 1));

  assert.equal(result.ok && result.value, false);
});

test("boundary: a team's later window is open when the GLOBAL window has already closed", async () => {
  const svc = await makeService({ teamId: 4, teamName: "Lab group A", opensAt: TEAM_OPEN, closesAt: TEAM_CLOSE });

  // 15:00 — well past the global 10:00 close, but inside the team's 14:00-16:00 window.
  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date("2026-03-01T15:00:00.000Z"));

  assert.equal(result.ok && result.value, true);
});

test("boundary: a team's later window is CLOSED during the global window (no silent widening)", async () => {
  const svc = await makeService({ teamId: 4, teamName: "Lab group A", opensAt: TEAM_OPEN, closesAt: TEAM_CLOSE });

  // 09:00 — inside the global 08:00-10:00 window, but the override moved this team to 14:00.
  // Replacement, not union: the student must be locked out.
  const result = await svc.isOpenForStudent(1, STUDENT_ID, new Date("2026-03-01T09:00:00.000Z"));

  assert.equal(result.ok && result.value, false);
});

// ── Service-level authorization ───────────────────────────────────────────────

test("authorization: a non-owning assistant cannot list a quiz's windows", async () => {
  const { QuizAvailabilityService } = await import("../src/Application/services/knowledge/QuizAvailabilityService");
  const svc = new QuizAvailabilityService(
    fakeQuizReadRepo(quizDetail(GLOBAL_OPEN, GLOBAL_CLOSE), /* owner */ false),
    fakeWindowRepo(null),
  );

  const result = await svc.listWindows(999, 1);

  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.statusCode, 403);
});

test("authorization: a non-owning assistant cannot set a team window", async () => {
  const { QuizAvailabilityService } = await import("../src/Application/services/knowledge/QuizAvailabilityService");
  const svc = new QuizAvailabilityService(
    fakeQuizReadRepo(quizDetail(null, null), false),
    fakeWindowRepo(null),
  );

  const result = await svc.setTeamWindow(999, 1, 4, { opensAt: null, closesAt: null });

  assert.equal(!result.ok && result.statusCode, 403);
});

test("authorization: a team from another subject cannot have a window attached", async () => {
  const { QuizAvailabilityService } = await import("../src/Application/services/knowledge/QuizAvailabilityService");
  const windowRepo = fakeWindowRepo(null);
  windowRepo.teamBelongsToQuizSubject = async () => ({ ok: true, value: false });
  const svc = new QuizAvailabilityService(fakeQuizReadRepo(quizDetail(null, null), true), windowRepo);

  const result = await svc.setTeamWindow(ASSISTANT_ID, 1, 4, { opensAt: null, closesAt: null });

  assert.equal(!result.ok && result.statusCode, 404);
});

test("validation: a window that closes before it opens is rejected rather than silently locking the team out", async () => {
  const { QuizAvailabilityService } = await import("../src/Application/services/knowledge/QuizAvailabilityService");
  const svc = new QuizAvailabilityService(fakeQuizReadRepo(quizDetail(null, null), true), fakeWindowRepo(null));

  const result = await svc.setTeamWindow(ASSISTANT_ID, 1, 4, {
    opensAt: "2026-03-01T16:00:00.000Z",
    closesAt: "2026-03-01T14:00:00.000Z",
  });

  assert.equal(!result.ok && result.statusCode, 400);
});
