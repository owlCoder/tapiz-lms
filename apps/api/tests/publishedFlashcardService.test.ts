import { test } from "node:test";
import assert from "node:assert/strict";
import { Ok, type Result } from "../src/shared/result";
import { PublishedFlashcardService, MAX_PUBLISHED_QUESTIONS } from "../src/Application/services/flashcard/PublishedFlashcardService";
import type { IPublishedFlashcardSetRepository } from "../src/Domain/repositories/flashcard/IPublishedFlashcardSetRepository";
import type { IQuestionBankReadRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionRepository } from "../src/Domain/repositories/knowledge/bank/IQuestionRepository";
import type { ISubjectAssistantBaseRepository } from "../src/Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../src/Domain/repositories/student_subject/IEnrollmentChecker";
import type { QuestionDetailDto } from "../src/Domain/dto/knowledge/QuestionBankDto";
import type { PublishedFlashcardInput, PublishedFlashcardSetDto } from "../src/Domain/dto/flashcard/PublishedFlashcardDto";

const OWNER_ASSISTANT = 7;
const OTHER_ASSISTANT = 8;
const STUDENT = 9;
const OWNED_BANK = 5;
const SUBJECT = 3;

const setDto: PublishedFlashcardSetDto = {
  id: 1,
  name: "Exam essentials",
  subjectId: SUBJECT,
  subjectName: "Algorithms",
  subjectAcademicYear: "2025/2026",
  assistantId: OWNER_ASSISTANT,
  cardCount: 1,
  publishedAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

function question(id: number, text: string, opts: Array<[string, boolean]>, explanation: string | null = null): QuestionDetailDto {
  return {
    id,
    text,
    type: "single",
    points: 1,
    position: 0,
    explanation,
    options: opts.map(([t, correct], i) => ({ id: i + 1, text: t, is_correct: correct, position: i })),
  };
}

type Harness = {
  service: PublishedFlashcardService;
  created: Array<{ assistantId: number; subjectId: number; name: string; cards: PublishedFlashcardInput[] }>;
  /** ids the bank-scoped question read was asked for, to prove no per-item fan-out. */
  questionReadCalls: Array<{ bankId: number; ids: number[] }>;
};

function harness(overrides: {
  ownership?: { assistantId: number; subjectId: number; publishedAt: Date | null } | null;
  bankOwner?: number;
  subjectAccess?: boolean;
  enrolled?: boolean;
  questionsInBank?: Record<number, QuestionDetailDto[]>;
} = {}): Harness {
  const created: Harness["created"] = [];
  const questionReadCalls: Harness["questionReadCalls"] = [];
  const questionsInBank = overrides.questionsInBank ?? {
    [OWNED_BANK]: [question(1, "What is a stable sort?", [["Preserves equal keys' order", true], ["Sorts in place", false]])],
  };

  const setRepo: IPublishedFlashcardSetRepository = {
    listByAssistant: async () => Ok([setDto]),
    listPublishedBySubject: async () => Ok([]),
    findById: async () => Ok(setDto),
    findOwnership: async () => Ok(
      overrides.ownership === undefined
        ? { assistantId: OWNER_ASSISTANT, subjectId: SUBJECT, publishedAt: null }
        : overrides.ownership,
    ),
    createWithCards: async (assistantId, subjectId, name, cards) => {
      created.push({ assistantId, subjectId, name, cards });
      return Ok({ ...setDto, cardCount: cards.length });
    },
    setPublished: async (_setId, publishedAt) => Ok({ ...setDto, publishedAt }),
    delete: async () => Ok(undefined),
    listCards: async () => Ok([{ id: 1, setId: 1, question: "Q", answer: "A", position: 0 }]),
  };

  const bankReadRepo = {
    isOwner: async (bankId: number, assistantId: number) =>
      Ok(bankId === OWNED_BANK && assistantId === (overrides.bankOwner ?? OWNER_ASSISTANT)),
  } as unknown as IQuestionBankReadRepository;

  const questionRepo = {
    findQuestionsByIdsInBank: async (bankId: number, ids: number[]): Promise<Result<QuestionDetailDto[]>> => {
      questionReadCalls.push({ bankId, ids });
      // Mirrors the real SQL: only questions actually in `bankId` come back.
      return Ok((questionsInBank[bankId] ?? []).filter((q) => ids.includes(q.id)));
    },
  } as unknown as IQuestionRepository;

  const subjectAssistantRepo = {
    hasAccess: async () => Ok(overrides.subjectAccess ?? true),
  } as unknown as ISubjectAssistantBaseRepository;

  const enrollmentChecker: IEnrollmentChecker = {
    isStudentEnrolled: async () => Ok(overrides.enrolled ?? true),
  };

  return {
    service: new PublishedFlashcardService(setRepo, bankReadRepo, questionRepo, subjectAssistantRepo, enrollmentChecker),
    created,
    questionReadCalls,
  };
}

// ── Bank ownership: the pre-exam exfiltration guard ──────────────────────────

test("publishFromBank: an assistant who does not own the bank is refused", async () => {
  const { service, created } = harness({ bankOwner: OTHER_ASSISTANT });

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Not mine", subjectId: SUBJECT, questionIds: [1],
  });

  assert.equal(result.ok, false);
  assert.equal(created.length, 0, "nothing may be published from a bank the caller does not own");
});

test("publishFromBank: question ids from a bank the caller does not own are dropped, not published", async () => {
  // Caller owns OWNED_BANK. Id 99 lives in a different bank; the bank-scoped read must not
  // return it, so another assistant's answer key cannot be laundered through this endpoint.
  const { service, created } = harness({
    questionsInBank: {
      [OWNED_BANK]: [question(1, "Mine", [["ok", true]])],
      42: [question(99, "Someone else's exam question", [["leaked answer", true]])],
    },
  });

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Mixed", subjectId: SUBJECT, questionIds: [1, 99],
  });

  assert.equal(result.ok, true);
  assert.equal(created[0]?.cards.length, 1);
  assert.equal(created[0]?.cards[0]?.question, "Mine");
  const answers = created[0]?.cards.map((c) => c.answer).join(" ") ?? "";
  assert.ok(!answers.includes("leaked answer"), "a foreign bank's answer must never be published");
});

test("publishFromBank: requires access to the target subject, not just ownership of the bank", async () => {
  const { service, created } = harness({ subjectAccess: false });

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Wrong subject", subjectId: 999, questionIds: [1],
  });

  assert.equal(result.ok, false);
  assert.equal(created.length, 0);
});

// ── Scoping: the token's id is what is persisted ─────────────────────────────

test("publishFromBank: persists the caller's assistant id, never one from the DTO", async () => {
  const { service, created } = harness();

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "  Trimmed name  ", subjectId: SUBJECT, questionIds: [1],
  });

  assert.equal(result.ok, true);
  assert.equal(created[0]?.assistantId, OWNER_ASSISTANT);
  assert.equal(created[0]?.name, "Trimmed name");
});

// ── Publishing is opt-in ─────────────────────────────────────────────────────

test("publishFromBank: a new set is a draft, so nothing reaches students until published", async () => {
  const { service } = harness();

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Draft", subjectId: SUBJECT, questionIds: [1],
  });

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.publishedAt, null);
});

test("setPublished: only the owning assistant can publish or retract", async () => {
  const { service } = harness({ ownership: { assistantId: OTHER_ASSISTANT, subjectId: SUBJECT, publishedAt: null } });

  const result = await service.setPublished(OWNER_ASSISTANT, 1, true);

  assert.equal(result.ok, false);
});

test("setPublished: retracting clears publishedAt", async () => {
  const { service } = harness();

  const result = await service.setPublished(OWNER_ASSISTANT, 1, false);

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.publishedAt, null);
});

// ── Card text: prompt/answer derivation ──────────────────────────────────────

test("publishFromBank: the card answer is the correct option text, joined for multi-answer", async () => {
  const { service, created } = harness({
    questionsInBank: {
      [OWNED_BANK]: [question(1, "Which are stable?", [["Merge", true], ["Quick", false], ["Insertion", true]])],
    },
  });

  await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, { name: "S", subjectId: SUBJECT, questionIds: [1] });

  assert.equal(created[0]?.cards[0]?.answer, "Merge, Insertion");
});

test("publishFromBank: an assistant-written explanation is preferred as the card answer", async () => {
  const { service, created } = harness({
    questionsInBank: {
      [OWNED_BANK]: [question(1, "Why?", [["Because", true]], "Stability preserves the relative order of equal keys.")],
    },
  });

  await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, { name: "S", subjectId: SUBJECT, questionIds: [1] });

  assert.equal(created[0]?.cards[0]?.answer, "Stability preserves the relative order of equal keys.");
});

// ── Caps and fan-out ─────────────────────────────────────────────────────────

test("publishFromBank: rejects more than MAX_PUBLISHED_QUESTIONS without touching the database", async () => {
  const { service, questionReadCalls, created } = harness();

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Too many",
    subjectId: SUBJECT,
    questionIds: Array.from({ length: MAX_PUBLISHED_QUESTIONS + 1 }, (_, i) => i + 1),
  });

  assert.equal(result.ok, false);
  assert.equal(questionReadCalls.length, 0, "the cap must be checked before any query");
  assert.equal(created.length, 0);
});

test("publishFromBank: reads every requested question in ONE query, with no per-item fan-out", async () => {
  const many = Array.from({ length: 50 }, (_, i) => question(i + 1, `Q${i + 1}`, [["A", true]]));
  const { service, questionReadCalls } = harness({ questionsInBank: { [OWNED_BANK]: many } });

  await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Bulk", subjectId: SUBJECT, questionIds: many.map((q) => q.id),
  });

  assert.equal(questionReadCalls.length, 1, "one bulk read, not one per question");
  assert.equal(questionReadCalls[0]?.ids.length, 50);
});

test("publishFromBank: an empty selection is refused", async () => {
  const { service, questionReadCalls } = harness();

  const result = await service.publishFromBank(OWNER_ASSISTANT, OWNED_BANK, {
    name: "Empty", subjectId: SUBJECT, questionIds: [],
  });

  assert.equal(result.ok, false);
  assert.equal(questionReadCalls.length, 0);
});

// ── Student reads ────────────────────────────────────────────────────────────

test("listForSubject: a non-enrolled student is refused", async () => {
  const { service } = harness({ enrolled: false });

  const result = await service.listForSubject(STUDENT, SUBJECT);

  assert.equal(result.ok, false);
});

test("listCardsAsStudent: a draft set is refused even for an enrolled student", async () => {
  const { service } = harness({ ownership: { assistantId: OWNER_ASSISTANT, subjectId: SUBJECT, publishedAt: null } });

  const result = await service.listCardsAsStudent(STUDENT, 1);

  assert.equal(result.ok, false);
});

test("listCardsAsStudent: a published set is readable by an enrolled student", async () => {
  const { service } = harness({
    ownership: { assistantId: OWNER_ASSISTANT, subjectId: SUBJECT, publishedAt: new Date("2026-01-02T00:00:00.000Z") },
  });

  const result = await service.listCardsAsStudent(STUDENT, 1);

  assert.equal(result.ok, true);
});

test("listCardsAsStudent: a published set in a subject the student is not enrolled in is refused", async () => {
  const { service } = harness({
    ownership: { assistantId: OWNER_ASSISTANT, subjectId: SUBJECT, publishedAt: new Date("2026-01-02T00:00:00.000Z") },
    enrolled: false,
  });

  const result = await service.listCardsAsStudent(STUDENT, 1);

  assert.equal(result.ok, false);
});

test("listCardsAsStudent: a missing set and a draft set yield the same error, so ids are not enumerable", async () => {
  const missing = await harness({ ownership: null }).service.listCardsAsStudent(STUDENT, 1);
  const draft = await harness({ ownership: { assistantId: OWNER_ASSISTANT, subjectId: SUBJECT, publishedAt: null } })
    .service.listCardsAsStudent(STUDENT, 1);

  assert.equal(missing.ok, false);
  assert.equal(draft.ok, false);
  // `error` is a StructuredError object, so compare it structurally rather than by reference:
  // what matters is that the code, params and status a student observes are indistinguishable.
  assert.ok(!missing.ok && !draft.ok);
  assert.equal(missing.statusCode, draft.statusCode);
  assert.deepEqual(
    missing.error,
    draft.error,
    "a student must not be able to tell 'draft' from 'does not exist'",
  );
});

/*
 * The structural half of the isolation guarantee: this service never receives a repository
 * that can reach `flashcard_sets`, so an assistant cannot read a student's private set through
 * it no matter what any gate does. Pinned as a test because it is a constructor-shape property
 * that a future "just add the flashcardSetRepo" refactor would silently break.
 */
test("PublishedFlashcardService: has no access to student-owned flashcard sets at all", async () => {
  const raw = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("../src/Application/services/flashcard/PublishedFlashcardService.ts", import.meta.url), "utf8"),
  );

  /*
   * Strip comments before asserting. The comments in that file discuss `flashcardSets` at
   * length precisely to explain why it is not touched, so a naive text scan would match its
   * own rationale. Only real code is evidence here.
   */
  const code = raw
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  assert.ok(!/IFlashcardSetRepository|IFlashcardRepository\b/.test(code),
    "this service must not depend on the student flashcard repositories");
  assert.ok(!/\bflashcardSets\b/.test(code),
    "this service must not reference the student-owned flashcardSets table");
});
