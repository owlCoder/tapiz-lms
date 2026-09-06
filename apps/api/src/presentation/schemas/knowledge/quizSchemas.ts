import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);

/** A large accumulated question bank stays in the low thousands; this is a generous ceiling. */
const MAX_QUIZ_QUESTION_IDS = 2000;
/** Tags drawn from stay in the tens/low hundreds; this is a generous ceiling, not a real limit. */
const MAX_QUIZ_DRAW_TAG_IDS = 200;

export const quizIdParamSchema   = z.object({ quizId: id });
export const attemptIdParamSchema = z.object({ attemptId: id });

export const createQuizBodySchema = z.object({
  title:            nonEmptyString.max(300),
  questionIds:      z.array(id).min(1).max(MAX_QUIZ_QUESTION_IDS).optional(),
  opensAt:          nonEmptyString,
  closesAt:         nonEmptyString,
  durationMinutes:  z.number().int().positive().optional(),
  maxAttempts:      z.number().int().positive().optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions:   z.boolean().optional(),
  showResultsAfter: z.enum(["submission", "closing"]).optional(),
  showDetailedResults: z.boolean().optional(),
  scoreColumnId:    z.number().int().positive().nullable().optional(),
  penaltyPercent:   z.number().min(0).max(100).nullable().optional(),
  drawCount:        z.number().int().positive().nullable().optional(),
  drawMode:         z.enum(["fixed", "bank"]).optional(),
  drawBankId:       id.nullable().optional(),
  drawTagIds:       z.array(id).max(MAX_QUIZ_DRAW_TAG_IDS).nullable().optional(),
  isPractice:       z.boolean().optional(),
  lockdownMode:     z.boolean().optional(),
});

export const updateQuizBodySchema = z.object({
  title:            nonEmptyString.max(300).optional(),
  questionIds:      z.array(id).min(1).max(MAX_QUIZ_QUESTION_IDS).optional(),
  opensAt:          z.string().nullable().optional(),
  closesAt:         z.string().nullable().optional(),
  durationMinutes:  z.number().int().positive().nullable().optional(),
  maxAttempts:      z.number().int().positive().optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions:   z.boolean().optional(),
  showResultsAfter: z.enum(["submission", "closing"]).optional(),
  showDetailedResults: z.boolean().optional(),
  scoreColumnId:    z.number().int().positive().nullable().optional(),
  penaltyPercent:   z.number().min(0).max(100).nullable().optional(),
  drawCount:        z.number().int().positive().nullable().optional(),
  drawMode:         z.enum(["fixed", "bank"]).optional(),
  drawBankId:       id.nullable().optional(),
  drawTagIds:       z.array(id).max(MAX_QUIZ_DRAW_TAG_IDS).nullable().optional(),
  isPractice:       z.boolean().optional(),
  lockdownMode:     z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const quizSubmitBodySchema = z.object({
  answers: z.array(z.object({
    questionId:      id,
    selectedOptions: z.array(id),
  })),
});

export const saveDraftBodySchema = z.object({
  answers: z.record(z.string(), z.array(id)),
});

/**
 * Focus-loss events reported by a lockdown-mode attempt (#41).
 *
 * `at` is deliberately NOT accepted from the client — the service stamps the time itself, so a
 * caller cannot write misleading history into what an assistant may read as evidence. `awayMs` has
 * to come from the browser (only it knows when focus returned) and is clamped in the service, so
 * the schema only rejects the obviously invalid rather than trying to validate honesty here.
 */
export const recordFocusEventsBodySchema = z.object({
  events: z
    .array(z.object({
      kind: z.enum(["fullscreen-exit", "visibility-hidden", "window-blur"]),
      awayMs: z.number().int().nonnegative().nullable().optional(),
    }))
    .min(1)
    .max(50),
});

// ── Per-team quiz availability windows (proposal #52) ─────────────────────────

export const quizTeamWindowParamSchema = z.object({ quizId: id, teamId: id });

/**
 * `{ offset: true }` follows the established convention in this repo (`formSchemas`,
 * `materialSchemas`, `officeHoursSchemas`, `postSchemas`, `resourceBookingSchemas` all define the
 * same local `isoDateTime`). It matters here because the web client builds these values with
 * `localDatetimeToIso`, which emits a local offset (`...+01:00`) rather than `Z` — plain
 * `.datetime()` rejects offsets and would 400 every save from a non-UTC browser.
 */
const isoDateTime = z.string().datetime({ offset: true });

/**
 * Both bounds are required (nullable, not optional) so a write always states the complete window.
 * A partial patch would let an assistant change one bound and leave the other at whatever it was,
 * which is the field-by-field merge this feature deliberately avoids — see QuizAvailabilityService.
 */
export const setQuizTeamWindowBodySchema = z.object({
  opensAt:  isoDateTime.nullable(),
  closesAt: isoDateTime.nullable(),
});
