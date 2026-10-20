import { test } from "node:test";
import assert from "node:assert/strict";
import "./testLifecycle";

process.env.JWT_SECRET = "test-secret";

/**
 * Characterization tests for `QuizAttemptStartService.startAttempt`'s question-sourcing rules.
 *
 * Every pre-existing startAttempt test uses `drawMode: "fixed"`, so the bank-mode branches and the
 * resume path had no coverage at all — and those are precisely the branches that differ. The rule
 * being pinned here is the one that is easy to break by consolidating the branches: bank mode must
 * never read the fixed-pool question cache, because that cache holds one frozen question set per
 * quiz and would hand every student the first student's draw.
 */

const QUIZ_ID = 1;
const STUDENT_ID = 9;
let nextQuizId = 900_000;

const baseQuiz = {
  id: QUIZ_ID,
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

function question(id: number) {
  return { id, text: `Q${id}`, type: "single", points: 1, options: [{ id: id * 10, text: "a", position: 0 }] };
}

/** Records which question source each run actually consulted. */
type Calls = { fixedPool: number; byIds: number[][]; drawn: boolean };

function buildService(quiz: Record<string, unknown>, opts: {
  active?: Record<string, unknown> | null;
  fixedPool?: ReturnType<typeof question>[];
} = {}) {
  const calls: Calls = { fixedPool: 0, byIds: [], drawn: false };

  const quizReadRepo = {
    findById: async () => ({ ok: true, value: quiz }),
    findQuizQuestionsWithOptions: async () => {
      calls.fixedPool += 1;
      return { ok: true, value: opts.fixedPool ?? [question(1), question(2)] };
    },
  };

  const quizAttemptRepo = {
    countAttempts: async () => ({ ok: true, value: 0 }),
    findActiveAttempt: async () => ({ ok: true, value: opts.active ?? null }),
    createAttempt: async (
      _q: number, _s: number, questionOrder: number[], optionOrders: Record<number, number[]>,
    ) => ({
      ok: true,
      value: { id: 99, startedAt: new Date(), questionOrder, optionOrders, draftAnswers: {} },
    }),
  };

  const questionRepo = {
    drawByBankAndTags: async () => {
      calls.drawn = true;
      return { ok: true, value: [question(7), question(8)] };
    },
    findQuestionsByIds: async (ids: number[]) => {
      calls.byIds.push(ids);
      return { ok: true, value: ids.map(question) };
    },
  };

  return { quizReadRepo, quizAttemptRepo, questionRepo, calls };
}

async function startWith(quiz: Record<string, unknown>, opts: Parameters<typeof buildService>[1] = {}) {
  const { QuizAttemptStartService } = await import(
    "../src/Application/services/knowledge/QuizAttemptStartService"
  );
  const deps = buildService(quiz, opts);
  const service = new QuizAttemptStartService(
    deps.quizReadRepo as never, deps.quizAttemptRepo as never, deps.questionRepo as never,
    { isStudentEnrolled: async () => ({ ok: true, value: true }) } as never,
  );
  const quizId = nextQuizId++;
  const result = await service.startAttempt(quizId, STUDENT_ID);
  return { result, calls: deps.calls };
}

const bankQuiz = { ...baseQuiz, drawMode: "bank", drawBankId: 4, drawCount: 2 };

// ── fresh attempt ──────────────────────────────────────────────────────────────

test("a fixed-mode attempt is built from the quiz's own question pool", async () => {
  const { result, calls } = await startWith(baseQuiz);

  assert.equal(result.ok, true);
  assert.equal(calls.drawn, false);
  assert.deepEqual(
    result.ok && result.value.questions.map((q) => q.id),
    [1, 2],
  );
});

test("a bank-mode attempt draws from the bank and never reads the fixed pool", async () => {
  // The fixed-pool read is what the Valkey cache fronts; touching it in bank mode is how every
  // student would end up with the first student's draw.
  const { result, calls } = await startWith(bankQuiz);

  assert.equal(result.ok, true);
  assert.equal(calls.drawn, true);
  assert.equal(calls.fixedPool, 0, "bank mode must not consult the fixed question pool");
  assert.deepEqual(result.ok && result.value.questions.map((q) => q.id), [7, 8]);
});

// ── resuming an open attempt ───────────────────────────────────────────────────

const openAttempt = {
  id: 55,
  startedAt: new Date(),
  questionOrder: [3, 4],
  optionOrders: {},
  draftAnswers: { 3: [30] },
};

test("resuming returns the existing attempt rather than creating a second one", async () => {
  const { result } = await startWith(baseQuiz, { active: openAttempt });

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.attemptId, 55);
  assert.deepEqual(result.ok && result.value.draftAnswers, { 3: [30] });
});

test("resuming a bank-mode attempt rebuilds from that attempt's own snapshotted ids", async () => {
  // The draw is per-attempt, so a resume must not re-draw: the student has to see the same
  // questions they were already answering.
  const { result, calls } = await startWith(bankQuiz, { active: openAttempt });

  assert.equal(result.ok, true);
  assert.equal(calls.drawn, false, "resume must not draw a fresh set from the bank");
  assert.deepEqual(calls.byIds, [[3, 4]]);
  assert.deepEqual(result.ok && result.value.questions.map((q) => q.id), [3, 4]);
});

test("a resumed attempt keeps its question order even when the pool lists them differently", async () => {
  const reversed = { ...openAttempt, questionOrder: [2, 1] };
  const { result } = await startWith(baseQuiz, { active: reversed });

  assert.deepEqual(result.ok && result.value.questions.map((q) => q.id), [2, 1]);
});
