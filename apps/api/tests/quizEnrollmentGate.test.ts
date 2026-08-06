import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

/**
 * Enrollment gate: `startAttempt` must refuse a student who is not enrolled in the quiz's subject.
 *
 * Before this gate existed, `POST /knowledge/quizzes/:id/start` only checked the availability
 * window, so anyone with a student account could start (and have graded) a quiz on a subject they
 * were never enrolled in. The gate lives in the service, not the route, so the Android app — the
 * only consumer of this endpoint — hits exactly this path. The Valkey enrollment set is
 * authoritative when present; these tests exercise the DB fallback, which is what runs on a cache
 * miss (and what unit tests can reach without a Valkey server).
 */

const QUIZ_ID = 1;
const STUDENT_ID = 9;
const SUBJECT_ID = 7;

const baseQuiz = {
  id: QUIZ_ID,
  subject_id: SUBJECT_ID,
  title: "Quiz",
  status: "open",
  isPractice: false,
  maxAttempts: 5,
  durationMinutes: null,
  shuffleQuestions: false,
  shuffleOptions: false,
  drawMode: "fixed",
  drawCount: null,
  drawBankId: null,
  drawTagIds: null,
  scoreColumnId: null,
  opensAt: null,
  closesAt: null,
  lockdownMode: false,
};

type EnrollmentResult = { ok: true; value: boolean } | { ok: false; error: { code: string }; statusCode: number };

function buildService(quiz: Record<string, unknown>, enrolled: EnrollmentResult, active: Record<string, unknown> | null = null) {
  const calls = { countAttempts: 0, createAttempt: 0, checkedSubjectIds: [] as Array<number | undefined> };

  const quizReadRepo = {
    findById: async () => ({ ok: true, value: quiz }),
    findQuizQuestionsWithOptions: async () => ({ ok: true, value: [] }),
  };

  const quizAttemptRepo = {
    countAttempts: async () => {
      calls.countAttempts += 1;
      return { ok: true, value: 0 };
    },
    findActiveAttempt: async () => ({ ok: true, value: active }),
    createAttempt: async () => {
      calls.createAttempt += 1;
      return { ok: true, value: { id: 99, startedAt: new Date(), questionOrder: [], optionOrders: {}, draftAnswers: {} } };
    },
  };

  const questionRepo = { findQuestionsByIds: async () => ({ ok: true, value: [] }) };

  const enrollmentChecker = {
    isStudentEnrolled: async (studentId: number, subjectId: number) => {
      calls.checkedSubjectIds.push(subjectId);
      return enrolled;
    },
  };

  return { quizReadRepo, quizAttemptRepo, questionRepo, enrollmentChecker, calls };
}

async function startWith(quiz: Record<string, unknown>, enrolled: EnrollmentResult, active: Record<string, unknown> | null = null) {
  const { QuizAttemptStartService } = await import("../src/Application/services/knowledge/QuizAttemptStartService");
  const deps = buildService(quiz, enrolled, active);
  const service = new QuizAttemptStartService(
    deps.quizReadRepo as never, deps.quizAttemptRepo as never, deps.questionRepo as never,
    deps.enrollmentChecker as never,
  );
  const result = await service.startAttempt(QUIZ_ID, STUDENT_ID);
  return { result, calls: deps.calls };
}

test("enrollment: a student not enrolled in the quiz's subject is refused with NOT_ENROLLED", async () => {
  const { result, calls } = await startWith(baseQuiz, { ok: true, value: false });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 403);
    assert.equal(result.error.code, "NOT_ENROLLED");
  }
  // The gate must fire before any attempt bookkeeping: no count, no row.
  assert.equal(calls.countAttempts, 0);
  assert.equal(calls.createAttempt, 0);
});

test("enrollment: the gate checks the quiz's own subject id", async () => {
  const { calls } = await startWith(baseQuiz, { ok: true, value: false });

  // Pinned so a rename of the DTO field silently stops the gate instead of silently widening it.
  assert.deepEqual(calls.checkedSubjectIds, [SUBJECT_ID]);
});

test("enrollment: an enrolled student starts normally", async () => {
  const { result, calls } = await startWith(baseQuiz, { ok: true, value: true });

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.attemptId, 99);
  assert.equal(calls.countAttempts, 1);
  assert.equal(calls.createAttempt, 1);
});

test("enrollment: resuming an existing attempt is also gated", async () => {
  // A bypass could otherwise start once while enrolled, then lose the enrollment and still resume.
  const active = { id: 55, startedAt: new Date(), questionOrder: [3], optionOrders: {}, draftAnswers: {} };
  const { result } = await startWith(baseQuiz, { ok: true, value: false }, active);

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 403);
    assert.equal(result.error.code, "NOT_ENROLLED");
  }
});

test("enrollment: practice quizzes are gated the same way", async () => {
  const { result } = await startWith({ ...baseQuiz, isPractice: true }, { ok: true, value: false });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "NOT_ENROLLED");
});

test("enrollment: a failed DB check propagates rather than failing open", async () => {
  const { result } = await startWith(baseQuiz, { ok: false, error: { code: "INTERNAL_ERROR" }, statusCode: 500 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 500);
    assert.equal(result.error.code, "INTERNAL_ERROR");
  }
});
