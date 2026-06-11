import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import { configureQuizSubmitBuffer, type QuizSubmitFlushDeps } from "./quizSubmitFlushContext";
import { flushPendingSubmissions, type FlushResult } from "./quizSubmitPersister";
import { backfillScoreCellsForQuiz, type BackfillResult } from "./quizSubmitScoreSync";
export { startQuizSubmitFlushWorker, stopQuizSubmitFlushWorker } from "./quizSubmitWorker";
export { backfillScoreCellsForQuiz };
export { configureQuizSubmitBuffer };
export type { QuizSubmitFlushDeps, BackfillResult };

// Global lock prevents concurrent flushes (parallel cron beats, warm instance worker + cron).
// TTL 60s: auto-expires if process dies mid-flush; next flush resumes after at most 60s.
const flushLockKey = () => cacheKey("quiz", "submit", "flush", "lock");
const FLUSH_LOCK_TTL_S = 60;

// waitForInFlight: when another flush already holds the lock, wait briefly for it to finish
// instead of returning immediately. Used by on-demand callers (assistant opening results) that
// must read fresh data right after — otherwise they could read a half-written flush. Background
// triggers (cron/worker) pass false so they never block.
export async function flushQuizSubmissions(
  waitForInFlight = false,
): Promise<FlushResult> {
  const valkey = getValkeyClient();

  const lockAcquired = await valkey.set(flushLockKey(), "1", "EX", FLUSH_LOCK_TTL_S, "NX");
  if (!lockAcquired) {
    if (!waitForInFlight) return { flushed: 0, skipped: 0 };
    // Poll up to ~3s for the in-flight flush to release the lock, then return so the caller
    // reads after it has committed. If it outlives the wait, the read is at worst slightly stale.
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const held = await valkey.exists(flushLockKey()).catch(() => 1);
      if (held === 0) break;
    }
    return { flushed: 0, skipped: 0 };
  }

  try {
    return await flushPendingSubmissions(valkey);
  } finally {
    await valkey.del(flushLockKey()).catch(() => {});
  }
}
