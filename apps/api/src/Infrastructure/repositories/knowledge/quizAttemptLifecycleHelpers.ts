import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizAttempts, questions, questionOptions, attemptAnswers } from "../../db/schema";
import type { AttemptQuestionDto, SubmitAnswerDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import type { QuizAttempt } from "../../../Domain/models/knowledge/QuizAttempt";
import { getValkeyClient } from "../../cache/valkeyClient";
import {
  isSubmissionCommitted,
  readBufferedSubmission,
} from "../../cache/quizSubmitBuffer";
import { rowToAttempt } from "./quizAttemptHelpers";
import {
  attemptDraftKey,
  attemptMetaKey,
  attemptQuestionsKey,
  ATTEMPT_QUESTIONS_TTL_S,
  AttemptMeta,
  metaToAttempt,
} from "./quizAttemptLifecycleShared";

export async function findAttemptWithCache(
  db: Db,
  attemptId: number,
): Promise<QuizAttempt | null> {
  const valkey = getValkeyClient();

  try {
    const raw = await valkey.get(attemptMetaKey(attemptId));
    if (raw !== null) {
      const meta = JSON.parse(raw) as AttemptMeta;
      const [draftRaw, pending] = await Promise.all([
        valkey.get(attemptDraftKey(attemptId, meta.studentId)).catch(() => null),
        readBufferedSubmission(attemptId),
      ]);

      if (pending) {
        const attempt = metaToAttempt(meta, attemptId);
        if (draftRaw) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
        attempt.submittedAt = new Date(pending.submittedAt);
        attempt.score = pending.score;
        attempt.maxScore = pending.maxScore;
        return attempt;
      }

      const committed = await isSubmissionCommitted(attemptId);
      if (!committed) {
        const attempt = metaToAttempt(meta, attemptId);
        if (draftRaw) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
        return attempt;
      }
    }
  } catch {
    // Valkey unavailable — fall through to DB.
  }

  const rows = await db.select().from(quizAttempts).where(eq(quizAttempts.id, attemptId)).limit(1);
  if (!rows[0]) return null;
  const attempt = rowToAttempt(rows[0]);

  try {
    const [draftRaw, pending] = await Promise.all([
      valkey.get(attemptDraftKey(attemptId, attempt.student_id)).catch(() => null),
      readBufferedSubmission(attemptId),
    ]);
    if (draftRaw !== null) attempt.draftAnswers = JSON.parse(draftRaw) as Record<number, number[]>;
    if (pending) {
      attempt.submittedAt = new Date(pending.submittedAt);
      attempt.score = pending.score;
      attempt.maxScore = pending.maxScore;
    }
  } catch {
    // non-fatal
  }

  return attempt;
}

export async function findAttemptQuestionsWithCache(
  db: Db,
  attemptId: number,
): Promise<AttemptQuestionDto[] | null> {
  const valkey = getValkeyClient();

  try {
    const cached = await valkey.get(attemptQuestionsKey(attemptId));
    if (cached !== null) return JSON.parse(cached) as AttemptQuestionDto[];
  } catch {
    // Valkey miss — fall through to DB.
  }

  const [attempt] = await db.select().from(quizAttempts).where(eq(quizAttempts.id, attemptId)).limit(1);
  if (!attempt) return null;

  const questionOrder = (attempt.questionOrder as number[]) ?? [];
  const optionOrders = (attempt.optionOrders as Record<number, number[]>) ?? {};
  if (questionOrder.length === 0) return [];

  const [questionRows, optionRows] = await Promise.all([
    db.select().from(questions).where(inArray(questions.id, questionOrder)).orderBy(asc(questions.position)),
    db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionOrder)).orderBy(asc(questionOptions.position)),
  ]);

  const questionMap = new Map(questionRows.map((question) => [question.id, question]));
  const optionsByQuestion = new Map<number, typeof optionRows>();
  for (const option of optionRows) {
    const list = optionsByQuestion.get(option.question_id) ?? [];
    list.push(option);
    optionsByQuestion.set(option.question_id, list);
  }

  const dto = questionOrder.flatMap((id) => {
    const question = questionMap.get(id);
    if (!question) return [];
    const options = optionsByQuestion.get(id) ?? [];
    const optionOrder = optionOrders[id] ?? [];
    const orderedOptions = optionOrder.length > 0
      ? optionOrder.map((optionId) => options.find((option) => option.id === optionId)).filter(Boolean) as typeof options
      : options;

    return [{
      id: question.id,
      text: question.text,
      type: question.type as "single" | "multiple" | "truefalse",
      points: question.points,
      options: orderedOptions.map((option) => ({ id: option.id, text: option.text, position: option.position })),
    }] satisfies AttemptQuestionDto[];
  });

  valkey.setex(attemptQuestionsKey(attemptId), ATTEMPT_QUESTIONS_TTL_S, JSON.stringify(dto)).catch(() => {});
  return dto;
}

/**
 * Appends focus-loss events to an attempt and bumps its counter (#41).
 *
 * The whole update is ONE statement built from the row's current values, because the alternative —
 * read the array, append in JS, write it back — is a lost-update race the moment two events arrive
 * close together, which is exactly what an alt-tab burst produces. `||` concatenates inside
 * Postgres, so concurrent appends serialise on the row lock instead of overwriting each other.
 *
 * The trailing slice keeps only the newest `maxEvents`; `focusLossCount` advances by the caller's
 * `countIncrement` rather than by `events.length`, so capping the list costs detail and never the
 * number. Those two are NOT interchangeable: `events` is already a capped sample by the time it
 * gets here, so counting it would undercount a long burst.
 *
 * Ownership and state live in the WHERE clause rather than in a preceding SELECT: a foreign
 * attempt, or one already submitted, matches no row and reports false. That is one round trip
 * instead of two on a path that fires during an exam.
 */
export async function appendFocusEvents(
  db: Db,
  attemptId: number,
  studentId: number,
  events: AttemptFocusEvent[],
  countIncrement: number,
  maxEvents: number,
): Promise<boolean> {
  const result = await db
    .update(quizAttempts)
    .set({
      focusLossCount: sql`${quizAttempts.focusLossCount} + ${countIncrement}`,
      focusEvents: sql`(
        SELECT COALESCE(jsonb_agg(e ORDER BY idx), '[]'::jsonb)
        FROM (
          SELECT e, idx
          FROM jsonb_array_elements(${quizAttempts.focusEvents} || ${JSON.stringify(events)}::jsonb)
            WITH ORDINALITY AS t(e, idx)
          ORDER BY idx DESC
          LIMIT ${maxEvents}
        ) kept
      )`,
    })
    .where(and(
      eq(quizAttempts.id, attemptId),
      eq(quizAttempts.student_id, studentId),
      isNull(quizAttempts.submittedAt),
    ));
  return (result.rowCount ?? 0) > 0;
}

export async function saveDraftWithFallback(
  db: Db,
  attemptId: number,
  studentId: number,
  answers: Record<number, number[]>,
  ttlSeconds: number,
): Promise<boolean> {
  try {
    await getValkeyClient().setex(attemptDraftKey(attemptId, studentId), ttlSeconds, JSON.stringify(answers));
    return true;
  } catch {
    const result = await db
      .update(quizAttempts)
      .set({ draftAnswers: answers as unknown as typeof quizAttempts.$inferInsert["draftAnswers"] })
      .where(and(
        eq(quizAttempts.id, attemptId),
        eq(quizAttempts.student_id, studentId),
        isNull(quizAttempts.submittedAt),
      ));
    return (result.rowCount ?? 0) > 0;
  }
}

export async function submitAttemptTransaction(
  db: Db,
  attemptId: number,
  studentId: number,
  score: number,
  maxScore: number,
  answers: SubmitAnswerDto[],
): Promise<boolean> {
  const submittedAt = new Date();

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(quizAttempts)
      .set({ submittedAt, score, maxScore })
      .where(and(
        eq(quizAttempts.id, attemptId),
        eq(quizAttempts.student_id, studentId),
        isNull(quizAttempts.submittedAt),
      ))
      .returning({ id: quizAttempts.id });
    if (updated.length === 0) return false;

    if (answers.length > 0) {
      await tx.insert(attemptAnswers).values(
        answers.map((answer) => ({
          attempt_id: attemptId,
          question_id: answer.questionId,
          selectedOptions: answer.selectedOptions as unknown as typeof attemptAnswers.$inferInsert["selectedOptions"],
        })),
      ).onConflictDoNothing();
    }
    return true;
  });
}
