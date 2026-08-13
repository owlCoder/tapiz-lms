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
    SET
      "submittedAt"  = v.submitted_at::timestamptz,
      score          = v.score::double precision,
      "maxScore"     = v.max_score::double precision,
      "draftAnswers" = NULL
    FROM jsonb_to_recordset(${JSON.stringify(entries.map((entry) => ({
      attempt_id: entry.attemptId,
      submitted_at: entry.submittedAt,
      score: entry.score,
      max_score: entry.maxScore,
    })))}::jsonb) AS v(attempt_id int, submitted_at text, score double precision, max_score double precision)
    WHERE qa.id = v.attempt_id
      AND qa."submittedAt" IS NULL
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
      INSERT INTO attempt_answers (attempt_id, question_id, "selectedOptions")
      SELECT v.attempt_id::int, v.question_id::int, v.selected_options::jsonb
      FROM jsonb_to_recordset(${JSON.stringify(allAnswers)}::jsonb)
        AS v(attempt_id int, question_id int, selected_options jsonb)
      ON CONFLICT DO NOTHING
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
