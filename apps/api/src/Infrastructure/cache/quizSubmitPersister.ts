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

export interface FlushResult {
  flushed: number;
  skipped: number;
}

export async function flushPendingSubmissions(valkey: Redis, deps: QuizSubmitFlushDeps): Promise<FlushResult> {
  await finalizeExpiredAttempts(deps);

  const keys = await valkey.smembers(pendingSubmitsSetKey());
  if (keys.length === 0) {
    await markFlushRun("quiz-submit");
    return { flushed: 0, skipped: 0 };
  }

  const rawValues = await valkey.mget(...keys);
  const entries: PendingSubmission[] = rawValues.flatMap((value) => {
    if (value === null) return [];
    const entry = parsePendingSubmission(value);
    if (!entry) {
      deps.logger.warn("QuizSubmitBuffer ignored malformed pending entry");
      return [];
    }
    return [entry];
  });

  if (entries.length === 0) {
    await valkey.del(pendingSubmitsSetKey()).catch(() => {});
    await markFlushRun("quiz-submit");
    return { flushed: 0, skipped: 0 };
  }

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

  const pipeline = valkey.pipeline();
  const pendingKeys = entries.map((entry) => pendingSubmitKey(entry.attemptId));
  pipeline.srem(pendingSubmitsSetKey(), ...pendingKeys);
  for (const entry of entries) {
    pipeline.del(pendingSubmitKey(entry.attemptId));
    pipeline.del(attemptCounterKey(entry.quizId, entry.studentId));
    pipeline.set(committedSubmitKey(entry.attemptId), "1", "EX", COMMITTED_TTL_S);
  }
  await pipeline.exec();

  const flushed = entries.length;
  await markFlushRun("quiz-submit");
  deps.logger.info(`QuizSubmitBuffer flush: flushed=${flushed}`);
  return { flushed, skipped: keys.length - rawValues.filter((value) => value !== null).length };
}
