import { z } from "zod";

/**
 * Response shapes mirror `Domain/dto/knowledge/*.ts` + the model classes returned directly
 * by some service methods (`QuestionBank`, `QuestionTag`, `Quiz`, `PracticalActivity`,
 * `ActivityAttachment`). All integer id/count/position fields use `z.int()` (never
 * `z.number()`) per the Phase 9/13 precedent — an unformatted `z.number()` crashes the
 * Kotlin/Android codegen with an unregistered BigDecimal serializer.
 */

// ── Banks / Questions / Tags ──────────────────────────────────────────────────

export const questionTypeSchema = z.enum(["single", "multiple", "truefalse"]);

const questionOptionSchema = z.object({
  id: z.int(),
  text: z.string(),
  position: z.int(),
});

const questionOptionWithCorrectSchema = questionOptionSchema.extend({
  is_correct: z.boolean(),
});

export const questionSummarySchema = z.object({
  id: z.int(),
  text: z.string(),
  type: questionTypeSchema,
  points: z.number(),
  position: z.int(),
});

const questionDetailTagSchema = z.object({
  id: z.int(),
  name: z.string(),
  color: z.string(),
});

export const questionDetailSchema = questionSummarySchema.extend({
  explanation: z.string().nullable(),
  options: z.array(questionOptionWithCorrectSchema),
  tags: z.array(questionDetailTagSchema).optional(),
});

export const questionDetailListSchema = z.array(questionDetailSchema);

export const questionBankSummarySchema = z.object({
  id: z.int(),
  name: z.string(),
  subject_id: z.int(),
  questionCount: z.int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  isLinked: z.boolean(),
});

export const questionBankSummaryListSchema = z.array(questionBankSummarySchema);

export const questionBankPagedSchema = z.object({
  data: questionBankSummaryListSchema,
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

export const questionDetailPagedSchema = z.object({
  data: questionDetailListSchema,
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

export const questionBankDetailSchema = questionBankSummarySchema.extend({
  questions: questionDetailListSchema,
});

/** `createBank`/`updateBank` return the `QuestionBank` model directly (not the summary/detail DTO). */
export const questionBankModelSchema = z.object({
  id: z.int(),
  name: z.string(),
  subject_id: z.int(),
  assistant_id: z.int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const questionDrawEntrySchema = z.object({
  id: z.int(),
  text: z.string(),
  type: questionTypeSchema,
  points: z.number(),
  tags: z
    .array(
      z.object({
        id: z.int(),
        name: z.string(),
        color: z.string(),
      }),
    )
    .optional(),
});

export const questionDrawListSchema = z.array(questionDrawEntrySchema);

export const importBankResultSchema = z.object({
  id: z.int(),
  name: z.string(),
  questionCount: z.int(),
});

export const bankDeleteSummarySchema = z.object({
  hasCompletedAttempts: z.boolean(),
  hasUnscoredAttempts: z.boolean(),
  totalAttempts: z.int(),
});

export const bankAttemptExportRowSchema = z.object({
  quizTitle: z.string(),
  studentIndex: z.int(),
  smer: z.string(),
  enrollmentYear: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  score: z.number(),
  maxScore: z.number(),
  submittedAt: z.string(),
});

export const bankAttemptExportListSchema = z.array(bankAttemptExportRowSchema);

/** `QuestionTag` model — returned directly by `listTags`/`createTag`/`updateTag`. */
export const questionTagSchema = z.object({
  id: z.int(),
  bank_id: z.int(),
  name: z.string(),
  color: z.string(),
});

export const questionTagListSchema = z.array(questionTagSchema);

export const messageResultSchema = z.object({
  message: z.string(),
});

// ── Quizzes ────────────────────────────────────────────────────────────────

export const showResultsAfterSchema = z.enum(["submission", "closing"]);

export const quizSummarySchema = z.object({
  id: z.int(),
  title: z.string(),
  subject_id: z.int(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  durationMinutes: z.int().nullable(),
  maxAttempts: z.int(),
  showResultsAfter: showResultsAfterSchema,
  showDetailedResults: z.boolean(),
  status: z.enum(["draft", "open", "closed"]),
  questionCount: z.int(),
  drawCount: z.int().nullable(),
  drawMode: z.enum(["fixed", "bank"]),
  isPractice: z.boolean(),
  // `.default(false)` mirrors the column (NOT NULL DEFAULT FALSE) rather than the omission being
  // an error: a quiz row read through a projection that predates this field, or a Valkey-cached
  // detail written before the deploy, has no value to send and 'not in lockdown' is the correct
  // reading. Consumers still always receive a boolean.
  lockdownMode: z.boolean().default(false),
  createdAt: z.string(),
});

export const quizSummaryListSchema = z.array(quizSummarySchema);

export const quizSummaryPagedSchema = z.object({
  data: quizSummaryListSchema,
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

export const quizDetailSchema = quizSummarySchema.extend({
  shuffleQuestions: z.boolean(),
  shuffleOptions: z.boolean(),
  scoreColumnId: z.int().nullable(),
  penaltyPercent: z.number().nullable(),
  drawCount: z.int().nullable(),
  drawMode: z.enum(["fixed", "bank"]),
  drawBankId: z.int().nullable(),
  drawTagIds: z.array(z.int()).nullable(),
  questionIds: z.array(z.int()),
  updatedAt: z.string(),
});

/** `createQuiz`/`updateQuiz` return the `Quiz` model directly (not the summary/detail DTO). */
export const quizModelSchema = z.object({
  id: z.int(),
  title: z.string(),
  subject_id: z.int(),
  assistant_id: z.int(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  durationMinutes: z.int().nullable(),
  maxAttempts: z.int(),
  shuffleQuestions: z.boolean(),
  shuffleOptions: z.boolean(),
  showResultsAfter: showResultsAfterSchema,
  showDetailedResults: z.boolean(),
  scoreColumnId: z.int().nullable(),
  penaltyPercent: z.number().nullable(),
  drawCount: z.int().nullable(),
  drawMode: z.enum(["fixed", "bank"]),
  drawBankId: z.int().nullable(),
  drawTagIds: z.array(z.int()).nullable(),
  isPractice: z.boolean(),
  // `.default(false)` mirrors the column (NOT NULL DEFAULT FALSE) rather than the omission being
  // an error: a quiz row read through a projection that predates this field, or a Valkey-cached
  // detail written before the deploy, has no value to send and 'not in lockdown' is the correct
  // reading. Consumers still always receive a boolean.
  lockdownMode: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const studentAttemptRowSchema = z.object({
  attemptId: z.int(),
  studentId: z.int(),
  studentName: z.string(),
  indexNumber: z.string(),
  smer: z.string(),
  enrollmentYear: z.int(),
  score: z.number().nullable(),
  maxScore: z.number().nullable(),
  submittedAt: z.string().nullable(),
  startedAt: z.string(),
  // Lockdown (#41). Defaulted rather than required for the same reason as `lockdownMode`: an
  // attempt row written before this deploy has no value to send, and 0 / [] is the correct
  // reading of its absence — the student simply never left a locked-down attempt.
  focusLossCount: z.int().default(0),
  focusEvents: z
    .array(z.object({
      at: z.string(),
      kind: z.enum(["fullscreen-exit", "visibility-hidden", "window-blur"]),
      awayMs: z.int().nullable(),
    }))
    .default([]),
});

export const quizResultsSummarySchema = z.object({
  quizId: z.int(),
  title: z.string(),
  totalSubmissions: z.int(),
  avgScore: z.number().nullable(),
  maxPossible: z.number(),
  distribution: z.array(z.object({ range: z.string(), count: z.int() })),
  submissions: z.array(studentAttemptRowSchema),
});

export const syncGradesResultSchema = z.object({
  written: z.int(),
});

export const questionStatEntrySchema = z.object({
  questionId: z.int(),
  questionText: z.string(),
  totalAnswers: z.int(),
  correctCount: z.int(),
  incorrectCount: z.int(),
  correctPercentage: z.number(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  discrimination: z.number().nullable(),
  discriminationLabel: z.enum(["good", "fair", "poor"]).nullable(),
  suspectFlag: z.boolean(),
  quality: z.object({
    status: z.enum(["insufficient_data", "healthy", "review"]),
    confidence: z.enum(["insufficient", "limited", "moderate", "high"]),
    responseCount: z.int(),
    minimumResponses: z.int(),
    sufficientData: z.boolean(),
    reviewCandidate: z.boolean(),
    signals: z.array(z.enum([
      "too_easy",
      "too_hard",
      "non_functioning_distractor",
      "low_discrimination",
      "negative_discrimination",
    ])),
  }),
  options: z.array(z.object({
    optionId: z.int(),
    optionText: z.string(),
    isCorrect: z.boolean(),
    selectionCount: z.int(),
    selectionPercentage: z.number(),
    status: z.enum(["correct_option", "functioning", "non_functioning", "insufficient_data"]),
  })),
});

export const questionStatsSchema = z.object({
  quizId: z.int(),
  totalAttempts: z.int(),
  minimumResponses: z.int(),
  questions: z.array(questionStatEntrySchema),
});

// ── Practical activities ────────────────────────────────────────────────────

const activityAttachmentSchema = z.object({
  id: z.int(),
  fileName: z.string(),
  mimeType: z.string(),
  size: z.int(),
  uploadedAt: z.string(),
});

export const practicalActivitySummarySchema = z.object({
  id: z.int(),
  title: z.string(),
  activityType: z.string(),
  visibleFrom: z.string().nullable(),
  uploadsOpenAt: z.string().nullable(),
  uploadsCloseAt: z.string().nullable(),
  maxFileSizeMb: z.int(),
  attachmentCount: z.int(),
  submissionCount: z.int(),
  createdAt: z.string(),
});

export const practicalActivitySummaryListSchema = z.array(practicalActivitySummarySchema);

export const practicalActivityDetailSchema = practicalActivitySummarySchema.extend({
  subject_id: z.int(),
  description: z.string(),
  allowedMimeTypes: z.array(z.string()),
  scoreColumnId: z.int().nullable(),
  attachments: z.array(activityAttachmentSchema),
});

/** `createActivity`/`updateActivity` return the `PracticalActivity` model directly. */
export const practicalActivityModelSchema = z.object({
  id: z.int(),
  subject_id: z.int(),
  assistant_id: z.int(),
  title: z.string(),
  activityType: z.string(),
  description: z.string(),
  visibleFrom: z.string().nullable(),
  uploadsOpenAt: z.string().nullable(),
  uploadsCloseAt: z.string().nullable(),
  allowedMimeTypes: z.array(z.string()),
  maxFileSizeMb: z.int(),
  scoreColumnId: z.int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const downloadUrlSchema = z.object({
  url: z.string(),
});

// ── Submissions / grading ───────────────────────────────────────────────────

const submissionFileSchema = z.object({
  id: z.int(),
  fileName: z.string(),
  mimeType: z.string(),
  size: z.int(),
  uploadedAt: z.string(),
});

export const submissionSchema = z.object({
  id: z.int(),
  studentId: z.int(),
  studentName: z.string(),
  indexNumber: z.string(),
  smer: z.string(),
  enrollmentYear: z.int(),
  score: z.number().nullable(),
  comment: z.string().nullable(),
  submittedAt: z.string(),
  files: z.array(submissionFileSchema),
});

export const submissionListSchema = z.array(submissionSchema);

export const mySubmissionSchema = z.object({
  id: z.int(),
  score: z.number().nullable(),
  comment: z.string().nullable(),
  submittedAt: z.string(),
  files: z.array(submissionFileSchema),
});

/** `getMySubmission` returns `null` when the student has not submitted yet (preserved as-is). */
export const mySubmissionOrNullSchema = mySubmissionSchema.nullable();

/** One ungraded submission row in the cross-subject grading queue. */
export const ungradedSubmissionSchema = z.object({
  submissionId: z.int(),
  activityId: z.int(),
  activityTitle: z.string(),
  subjectId: z.int(),
  subjectName: z.string(),
  studentId: z.int(),
  studentName: z.string(),
  submittedAt: z.string(),
  deadline: z.string().nullable(),
});

export const gradingQueueSchema = z.array(ungradedSubmissionSchema);

/** AntiCheat exact-match group: submission files sharing an identical content-hash within one activity. */
export const duplicateGroupSchema = z.object({
  files: z.array(z.object({
    submissionId: z.int(),
    studentId: z.int(),
    studentName: z.string(),
    fileId: z.int(),
    fileName: z.string(),
  })),
});

export const duplicateGroupListSchema = z.array(duplicateGroupSchema);

// ── Per-team quiz availability windows (proposal #52) ─────────────────────────

/** One team's override of a quiz's availability window. Both bounds always travel together. */
export const quizTeamWindowSchema = z.object({
  teamId: z.int(),
  teamName: z.string(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  updatedAt: z.string(),
});

/**
 * Assistant-facing list. The quiz's global window is returned alongside the overrides on purpose:
 * an override REPLACES the global window for its team, so showing both is what makes the
 * precedence visible in the UI instead of something the assistant has to infer.
 */
export const quizTeamWindowListSchema = z.object({
  quizId: z.int(),
  globalOpensAt: z.string().nullable(),
  globalClosesAt: z.string().nullable(),
  overrides: z.array(quizTeamWindowSchema),
});

/** Student-facing: the one window that actually applies to the caller, and where it came from. */
export const effectiveQuizWindowSchema = z.object({
  quizId: z.int(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  source: z.enum(["global", "team"]),
  teamId: z.int().nullable(),
  teamName: z.string().nullable(),
});
