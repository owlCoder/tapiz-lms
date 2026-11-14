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
import { attemptAnswers } from "../db/schema/knowledge.schema";

const ATTEMPT_BATCH_SIZE = 100;
const ANSWER_BATCH_SIZE = 500;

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
 * propagates and leaves the entries pending. Committed batches can be replayed safely.
 */
async function persistIsolatingMissingRows(
  entries: PendingSubmission[],
  deps: QuizSubmitFlushDeps,
): Promise<{ persisted: PendingSubmission[]; discarded: PendingSubmission[] }> {
  const persisted: PendingSubmission[] = [];
  const discarded: PendingSubmission[] = [];
  for (let offset = 0; offset < entries.length; offset += ATTEMPT_BATCH_SIZE) {
    const batch = entries.slice(offset, offset + ATTEMPT_BATCH_SIZE);
    try {
      await persistEntries(batch, deps);
      persisted.push(...batch);
      continue;
    } catch (error) {
      if (!isForeignKeyError(error)) throw error;
    }
    for (const entry of batch) {
      try {
        await persistEntries([entry], deps);
        persisted.push(entry);
      } catch (error) {
        if (!isForeignKeyError(error)) throw error;
        discarded.push(entry);
      }
    }
  }
  if (discarded.length > 0) {
    deps.logger.warn("QuizSubmitBuffer discarded submissions whose attempt or question no longer exists", {
      attemptIds: discarded.map((entry) => entry.attemptId),
    });
  }
  await flushScoreCells(persisted, deps);
  return { persisted, discarded };
}

async function persistEntries(entries: PendingSubmission[], deps: QuizSubmitFlushDeps): Promise<void> {
  const ids = sql.join(entries.map(({ attemptId }) => sql`${attemptId}`), sql`, `);
  const submittedDates = sql.join(entries.map(({ attemptId, submittedAt }) => {
    // Pending submissions store UTC ISO timestamps. SQL datetime strings retain fractional precision.
    const utcDateTime = submittedAt.replace("T", " ").replace(/Z$/, "");
    return sql`WHEN ${attemptId} THEN CAST(${utcDateTime} AS DATETIME(6))`;
  }), sql` `);
  const scores = sql.join(entries.map(({ attemptId, score }) => sql`WHEN ${attemptId} THEN ${score}`), sql` `);
  const maxScores = sql.join(entries.map(({ attemptId, maxScore }) => sql`WHEN ${attemptId} THEN ${maxScore}`), sql` `);
  const answers = entries.flatMap((entry) =>
    entry.answers.map(({ questionId, selectedOptions }) => ({
      attempt_id: entry.attemptId,
      question_id: questionId,
      selectedOptions,
    })),
  );

  await deps.db.transaction(async (tx) => {
    await tx.execute(sql`
      UPDATE quiz_attempts
      SET submittedAt = CASE id ${submittedDates} END,
          score = CASE id ${scores} END,
          maxScore = CASE id ${maxScores} END,
          draftAnswers = NULL
      WHERE submittedAt IS NULL AND id IN (${ids})
    `);
    for (let offset = 0; offset < answers.length; offset += ANSWER_BATCH_SIZE) {
      await tx.insert(attemptAnswers).values(answers.slice(offset, offset + ANSWER_BATCH_SIZE))
        .onDuplicateKeyUpdate({ set: { selectedOptions: sql`${attemptAnswers.selectedOptions}` } });
    }
  });
}
