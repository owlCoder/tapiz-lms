import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

/**
 * Enrollment gate: `startAttempt` must refuse a student who is not enrolled in the quiz's subject.
 *
 * Before this gate existed, `POST /knowledge/quizzes/:id/start` only checked the availability
 * window, so anyone with a student account could start (and have graded) a quiz on a subject they
 * were never enrolled in. The gate lives in the service, not the route, so the Android app — the
 * only consumer of this endpoint — hits exactly this path.
 *
 * The gate is DATABASE-authoritative. The Valkey enrollment set (warmed by the attendance scan) is
 * a fire-and-forget snapshot whose updates swallow errors, so a stale positive can outlive a
 * removal by up to the 24h TTL. No cache value may grant quiz access, which is why these tests
 * pin the outcome to the checker's verdict alone and assert the checker is consulted on EVERY
 * start and resume.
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
  const calls = {
    checked: 0,
    checkedSubjects: [] as Array<number | undefined>,
    countAttempts: 0,
    findActiveAttempt: 0,
    createAttempt: 0,
    questions: 0,
  };

  const quizReadRepo = {
    findById: async () => ({ ok: true, value: quiz }),
    findQuizQuestionsWithOptions: async () => {
      calls.questions += 1;
      return { ok: true, value: [{ id: 1, options: [] }] };
    },
  };

  const quizAttemptRepo = {
    countAttempts: async () => {
      calls.countAttempts += 1;
      return { ok: true, value: 0 };
    },
    findActiveAttempt: async () => {
      calls.findActiveAttempt += 1;
      return { ok: true, value: active };
    },
    createAttempt: async () => {
      calls.createAttempt += 1;
      return { ok: true, value: { id: 99, startedAt: new Date(), questionOrder: [], optionOrders: {}, draftAnswers: {} } };
    },
  };

  const questionRepo = {
    drawByBankAndTags: async () => ({ ok: true, value: [] }),
    findQuestionsByIds: async () => {
      calls.questions += 1;
      return { ok: true, value: [{ id: 1, options: [] }] };
    },
  };

  const enrollmentChecker = {
    isStudentEnrolled: async (studentId: number, subjectId: number) => {
      calls.checked += 1;
      calls.checkedSubjects.push(subjectId);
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

test("a stale positive cache cannot grant access: the DB verdict (false) refuses the student", async () => {
  // Even if the (non-authoritative) enrollment cache still lists the student after a removal that
  // failed to propagate, the DB is the gate: `false` here must refuse.
  const { result, calls } = await startWith(baseQuiz, { ok: true, value: false });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 403);
    assert.equal(result.error.code, "NOT_ENROLLED");
  }
  // The gate must fire before any attempt bookkeeping: no count, no active lookup, no row.
  assert.equal(calls.countAttempts, 0);
  assert.equal(calls.findActiveAttempt, 0);
  assert.equal(calls.createAttempt, 0);
  assert.equal(calls.questions, 0);
});

test("a stale negative cache cannot deny a genuinely enrolled student: the DB verdict (true) allows", async () => {
  const { result, calls } = await startWith(baseQuiz, { ok: true, value: true });

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.attemptId, 99);
  // Every start pays exactly one DB enrollment check — the cache is never a shortcut.
  assert.equal(calls.checked, 1);
});

test("the gate checks the quiz's own subject id", async () => {
  const { calls } = await startWith(baseQuiz, { ok: true, value: false });

  // Pinned so a rename of the DTO field silently stops the gate instead of silently widening it.
  assert.deepEqual(calls.checkedSubjects, [SUBJECT_ID]);
});

test("removing a student blocks them from RESUMING an existing attempt", async () => {
  // A bypass could otherwise start once while enrolled, then lose the enrollment and still resume.
  const active = { id: 55, startedAt: new Date(), questionOrder: [3], optionOrders: {}, draftAnswers: {} };
  const { result, calls } = await startWith(baseQuiz, { ok: true, value: false }, active);

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 403);
    assert.equal(result.error.code, "NOT_ENROLLED");
  }
  // The resume path must also pay the DB check and never reach the active-attempt lookup.
  assert.equal(calls.checked, 1);
  assert.equal(calls.findActiveAttempt, 0);
});

test("practice quizzes are gated the same way", async () => {
  const { result } = await startWith({ ...baseQuiz, isPractice: true }, { ok: true, value: false });

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "NOT_ENROLLED");
});

test("a DB failure fails closed: the attempt cannot start", async () => {
  const { result } = await startWith(baseQuiz, { ok: false, error: { code: "INTERNAL_ERROR" }, statusCode: 500 });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.statusCode, 500);
    assert.equal(result.error.code, "INTERNAL_ERROR");
  }
});

test("question and attempt repositories are never touched before enrollment succeeds", async () => {
  // Enrolled => repos are used (sanity that the tracking below actually fires for the allowed path).
  const allowed = await startWith(baseQuiz, { ok: true, value: true });
  assert.equal(allowed.calls.countAttempts, 1);
  assert.equal(allowed.calls.createAttempt, 1);

  // Not enrolled => none of the attempt/quiz/question machinery runs.
  const refused = await startWith(baseQuiz, { ok: true, value: false });
  assert.equal(refused.calls.checked, 1);
  assert.equal(refused.calls.countAttempts, 0);
  assert.equal(refused.calls.findActiveAttempt, 0);
  assert.equal(refused.calls.createAttempt, 0);
  assert.equal(refused.calls.questions, 0);
});
