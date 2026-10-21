import { sql } from "drizzle-orm";
import type Redis from "ioredis";
import { markFlushRun } from "./flushHeartbeat";
import {
  pendingSubmitKey,
  committedSubmitKey,
  pendingSubmitsSetKey,
  attemptCounterKey,
  COMMITTED_TTL_S,
  type PendingSubmission,
  parsePendingSubmission,
} from "./quizSubmitBuffer";
import type { QuizSubmitFlushDeps } from "./quizSubmitFlushContext";
import { finalizeExpiredAttempts } from "./quizSubmitExpiredAttemptFinalizer";
import { flushScoreCells } from "./quizSubmitScoreSync";
import { isForeignKeyError } from "../../shared/databaseErrors";

export interface FlushResult {
  flushed: number;
  skipped: number;
}

export async function flushPendingSubmissions(valkey: Redis, deps: QuizSubmitFlushDeps): Promise<FlushResult> {
  await finalizeExpiredAttempts(deps);

  const setKey = pendingSubmitsSetKey();
  const keys = await valkey.smembers(setKey);
  if (keys.length === 0) {
    await markFlushRun("quiz-submit");
    return { flushed: 0, skipped: 0 };
  }

  const rawValues = await valkey.mget(...keys);
  const entries: PendingSubmission[] = [];
  const unusable: string[] = [];
  keys.forEach((key, index) => {
    const value = rawValues[index];
    if (value === null) { unusable.push(key); return; }
    const entry = parsePendingSubmission(value);
    if (!entry) {
      // Unregistered but NOT deleted: the raw submission stays in Valkey for manual inspection.
      deps.logger.error("QuizSubmitBuffer left a malformed pending entry for inspection", { key });
      unusable.push(key);
      return;
    }
    entries.push(entry);
  });
  // Remove only these members, never the whole set: a submission buffered after SMEMBERS must stay registered.
  if (unusable.length > 0) await valkey.srem(setKey, ...unusable).catch(() => {});
  if (entries.length === 0) {
    await markFlushRun("quiz-submit");
    return { flushed: 0, skipped: unusable.length };
  }

  const { persisted, discarded } = await persistIsolatingMissingRows(entries, deps);

  const pipeline = valkey.pipeline();
  const done = [...persisted, ...discarded];
  pipeline.srem(setKey, ...done.map((entry) => pendingSubmitKey(entry.attemptId)));
  for (const entry of done) {
    pipeline.del(pendingSubmitKey(entry.attemptId));
    pipeline.del(attemptCounterKey(entry.quizId, entry.studentId));
    pipeline.set(committedSubmitKey(entry.attemptId), "1", "EX", COMMITTED_TTL_S);
  }
  await pipeline.exec();

  await markFlushRun("quiz-submit");
  deps.logger.info(`QuizSubmitBuffer flush: flushed=${persisted.length}`);
  return { flushed: persisted.length, skipped: unusable.length + discarded.length };
}

/**
 * Commits a batch. If it hits a missing foreign key (the attempt or a question was deleted while the
 * submission waited), retries entry by entry so only those are discarded; any other error
 * propagates and leaves every entry pending for the next run. Each statement is idempotent, so
 * re-running a partly applied entry is safe.
 */
async function persistIsolatingMissingRows(
  entries: PendingSubmission[],
  deps: QuizSubmitFlushDeps,
): Promise<{ persisted: PendingSubmission[]; discarded: PendingSubmission[] }> {
  try {
    await persistEntries(entries, deps);
    return { persisted: entries, discarded: [] };
  } catch (error) {
    if (!isForeignKeyError(error)) throw error;
  }
  const persisted: PendingSubmission[] = [];
  const discarded: PendingSubmission[] = [];
  for (const entry of entries) {
    try {
      await persistEntries([entry], deps);
      persisted.push(entry);
    } catch (error) {
      if (!isForeignKeyError(error)) throw error;
      discarded.push(entry);
    }
  }
  deps.logger.warn("QuizSubmitBuffer discarded submissions whose attempt or question no longer exists", {
    attemptIds: discarded.map((entry) => entry.attemptId),
  });
  return { persisted, discarded };
}

async function persistEntries(entries: PendingSubmission[], deps: QuizSubmitFlushDeps): Promise<void> {
  const db = deps.db;
  await db.execute(sql`
    UPDATE quiz_attempts AS qa
    JOIN JSON_TABLE(${JSON.stringify(entries.map((entry) => ({
      attempt_id: entry.attemptId,
      submitted_at: entry.submittedAt,
      score: entry.score,
      max_score: entry.maxScore,
    })))}, '$[*]' COLUMNS (
      attempt_id INT PATH '$.attempt_id',
      submitted_at DATETIME(6) PATH '$.submitted_at',
      score DOUBLE PATH '$.score',
      max_score DOUBLE PATH '$.max_score'
    )) AS v ON qa.id = v.attempt_id
    SET qa.submittedAt = v.submitted_at,
        qa.score = v.score,
        qa.maxScore = v.max_score,
        qa.draftAnswers = NULL
    WHERE qa.submittedAt IS NULL
  `);

  const allAnswers = entries.flatMap((entry) =>
    entry.answers.map((answer) => ({
      attempt_id: entry.attemptId,
      question_id: answer.questionId,
      selected_options: answer.selectedOptions,
    })),
  );

  if (allAnswers.length > 0) {
    await db.execute(sql`
      INSERT INTO attempt_answers (attempt_id, question_id, selectedOptions)
      SELECT v.attempt_id, v.question_id, v.selected_options
      FROM JSON_TABLE(${JSON.stringify(allAnswers)}, '$[*]' COLUMNS (
        attempt_id INT PATH '$.attempt_id',
        question_id INT PATH '$.question_id',
        selected_options JSON PATH '$.selected_options'
      )) AS v
      ON DUPLICATE KEY UPDATE selectedOptions = attempt_answers.selectedOptions
    `);
  }

  await flushScoreCells(entries, deps);
}
