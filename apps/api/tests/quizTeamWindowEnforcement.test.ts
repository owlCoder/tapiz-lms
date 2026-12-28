import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import "./testLifecycle";
import type { ResolvedTeamWindow } from "../src/Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";

process.env.JWT_SECRET = "test-secret";
process.env.CACHE_PREFIX = `test:quiz-team-window-enforcement:${randomUUID()}`;

/**
 * Server-side enforcement of per-team quiz availability windows (proposal #52).
 *
 * These tests exercise `QuizAttemptStartService.startAttempt` directly — the same code path a
 * student reaches by calling `POST /knowledge/quizzes/:quizId/start` with curl. Nothing here goes
 * through the UI, which is the point: a student outside their effective window must be refused by
 * the server even when no client-side guard runs.
 */

const QUIZ_ID = 1;
const STUDENT_ID = 9;
let nextQuizId = 900_000;

const GLOBAL_OPEN = new Date("2026-03-01T08:00:00.000Z");
const GLOBAL_CLOSE = new Date("2026-03-01T10:00:00.000Z");
const TEAM_OPEN = new Date("2026-03-01T14:00:00.000Z");
const TEAM_CLOSE = new Date("2026-03-01T16:00:00.000Z");

function baseQuiz(opensAt: Date | null, closesAt: Date | null) {
  return {
    id: QUIZ_ID,
    title: "Midterm",
    subject_id: 3,
    // `status` is derived from the GLOBAL window. It is deliberately set to "open" in every case
    // below, including the ones that must be refused — proving the gate is the effective window
    // and not this string.
    status: "open",
    opensAt,
    closesAt,
    maxAttempts: 99,
    durationMinutes: null,
    shuffleQuestions: false,
    shuffleOptions: false,
    drawMode: "fixed",
    drawCount: null,
    scoreColumnId: null,
    isPractice: false,
  };
}

function deps(quiz: Record<string, unknown>) {
  return {
    quizReadRepo: {
      findById: async () => ({ ok: true, value: quiz }),
      findQuizQuestionsWithOptions: async () => ({ ok: true, value: [{ id: 1, options: [] }] }),
    },
    quizAttemptRepo: {
      countAttempts: async () => ({ ok: true, value: 0 }),
      findActiveAttempt: async () => ({ ok: true, value: null }),
      createAttempt: async () => ({
        ok: true,
        value: { id: 99, startedAt: new Date(), questionOrder: [], optionOrders: {}, draftAnswers: {} },
      }),
    },
    questionRepo: { findQuestionsByIds: async () => ({ ok: true, value: [] }) },
  };
}

function windowRepo(override: ResolvedTeamWindow | null, fail = false) {
  return {
    listByQuiz: async () => ({ ok: true, value: [] }),
    upsert: async () => ({ ok: true, value: {} }),
    remove: async () => ({ ok: true, value: true }),
    teamBelongsToQuizSubject: async () => ({ ok: true, value: true }),
    findForStudent: async () =>
      fail ? { ok: false, error: "boom", statusCode: 500 } : { ok: true, value: override },
  };
}

async function startAt(
  quiz: Record<string, unknown>,
  override: ResolvedTeamWindow | null,
  now: Date,
  opts: { failLookup?: boolean } = {},
) {
  const { QuizAttemptStartService } = await import("../src/Application/services/knowledge/QuizAttemptStartService");
  const quizId = nextQuizId++;
  const d = deps({ ...quiz, id: quizId });
  const service = new QuizAttemptStartService(
    d.quizReadRepo as never,
    d.quizAttemptRepo as never,
    d.questionRepo as never,
    { isStudentEnrolled: async () => ({ ok: true, value: true }) } as never,
    windowRepo(override, opts.failLookup) as never,
  );

  // Freeze "now" so the boundary assertions are exact rather than racing the clock.
  const RealDate = Date;
  class FrozenDate extends RealDate {
    constructor(...args: ConstructorParameters<typeof Date>) {
      if (args.length === 0) super(now.getTime());
      else super(...args);
    }
    static now() { return now.getTime(); }
  }
  globalThis.Date = FrozenDate as DateConstructor;
  try {
    return await service.startAttempt(quizId, STUDENT_ID);
  } finally {
    globalThis.Date = RealDate;
  }
}

// ── No override: the global window still governs, unchanged ───────────────────

test("enforcement: a student with no override can start inside the global window", async () => {
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), null, new Date("2026-03-01T09:00:00.000Z"));

  assert.equal(result.ok, true);
});

test("enforcement: a student with no override is refused BEFORE the global window opens", async () => {
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), null, new Date("2026-03-01T07:59:59.999Z"));

  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.statusCode, 403);
});

test("enforcement: a student with no override is refused AFTER the global window closes", async () => {
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), null, new Date("2026-03-01T10:00:00.001Z"));

  assert.equal(result.ok, false);
});

// ── Override present: it replaces the global window in BOTH directions ────────

const teamOverride: ResolvedTeamWindow = {
  teamId: 4,
  teamName: "Lab group A",
  opensAt: TEAM_OPEN,
  closesAt: TEAM_CLOSE,
};

test("enforcement: an overridden student is REFUSED during the global window (the override narrows access)", async () => {
  // 09:00 is inside the quiz's global 08:00-10:00 window and `status` says "open", so without
  // server-side resolution this student would be let in. The override moved their group to 14:00.
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), teamOverride, new Date("2026-03-01T09:00:00.000Z"));

  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.statusCode, 403);
});

test("enforcement: an overridden student CAN start after the global window has closed", async () => {
  // 15:00 is past the global close but inside the team's 14:00-16:00 window. This is the whole
  // point of the feature: two lab groups sitting the same quiz at different times.
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), teamOverride, new Date("2026-03-01T15:00:00.000Z"));

  assert.equal(result.ok, true);
});

test("enforcement: exactly at the team's opensAt is allowed (inclusive lower bound)", async () => {
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), teamOverride, new Date(TEAM_OPEN));

  assert.equal(result.ok, true);
});

test("enforcement: one millisecond before the team's opensAt is refused", async () => {
  const result = await startAt(
    baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE),
    teamOverride,
    new Date(TEAM_OPEN.getTime() - 1),
  );

  assert.equal(result.ok, false);
});

test("enforcement: exactly at the team's closesAt is allowed (inclusive upper bound)", async () => {
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), teamOverride, new Date(TEAM_CLOSE));

  assert.equal(result.ok, true);
});

test("enforcement: one millisecond after the team's closesAt is refused", async () => {
  const result = await startAt(
    baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE),
    teamOverride,
    new Date(TEAM_CLOSE.getTime() + 1),
  );

  assert.equal(result.ok, false);
});

test("enforcement: an override with both bounds null makes the team unrestricted, not global", async () => {
  const unrestricted: ResolvedTeamWindow = { teamId: 4, teamName: "Lab group A", opensAt: null, closesAt: null };

  // Long after the global window closed — allowed only because the override row exists.
  const result = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), unrestricted, new Date("2026-06-01T00:00:00.000Z"));

  assert.equal(result.ok, true);
});

// ── Two teams (constraint-relaxation guard) ───────────────────────────────────

test("enforcement: with two candidate overrides the repository yields exactly one, and that one governs", async () => {
  // `uq_project_team_members_subject_student` makes multi-team membership impossible today, so
  // this asserts the contract the resolver relies on: `findForStudent` returns a SINGLE window
  // (lowest team id, via ORDER BY + LIMIT 1), never a blend of two. Here the lower-id team's
  // window is the one returned, and the student is judged by it alone — a time that falls only
  // inside the *other* team's window must still be refused.
  const lowerIdTeam: ResolvedTeamWindow = {
    teamId: 4,
    teamName: "Lab group A",
    opensAt: TEAM_OPEN,
    closesAt: TEAM_CLOSE,
  };

  const insideOtherTeamOnly = new Date("2026-03-01T18:00:00.000Z"); // team 5's hypothetical slot
  const refused = await startAt(baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE), lowerIdTeam, insideOtherTeamOnly);
  assert.equal(refused.ok, false);

  const insideWinningTeam = await startAt(
    baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE),
    lowerIdTeam,
    new Date("2026-03-01T15:00:00.000Z"),
  );
  assert.equal(insideWinningTeam.ok, true);
});

// ── Failure mode ─────────────────────────────────────────────────────────────

test("enforcement: an override lookup failure is refused OUTSIDE the global window", async () => {
  // Outside the global window with a failing override lookup — must still be refused rather than
  // failing open on the override.
  const result = await startAt(
    baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE),
    null,
    new Date("2026-03-01T20:00:00.000Z"),
    { failLookup: true },
  );

  assert.equal(result.ok, false);
});

test("enforcement: an override lookup failure is refused INSIDE the global window too", async () => {
  // The case a global-window fallback cannot cover. Because an override REPLACES the global window,
  // a failed lookup leaves the effective window unknowable: this student's team may well be the
  // 14:00-16:00 group, for whom 09:00 is closed. Re-checking the global bounds would return Ok here
  // and hand out access on a DB blip — precisely the students the feature exists to gate. With the
  // window unknown the only safe answer is refusal, so this must NOT depend on `now` being outside
  // the global window.
  const result = await startAt(
    baseQuiz(GLOBAL_OPEN, GLOBAL_CLOSE),
    teamOverride,
    new Date("2026-03-01T09:00:00.000Z"),
    { failLookup: true },
  );

  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.statusCode, 403);
});

test("enforcement: a quiz with no global window at all stays startable for a student with no override", async () => {
  // Regression guard for the pre-#52 behaviour of open-ended quizzes.
  const result = await startAt(baseQuiz(null, null), null, new Date("2026-03-01T09:00:00.000Z"));

  assert.equal(result.ok, true);
});
