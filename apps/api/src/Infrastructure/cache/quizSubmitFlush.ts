import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import type { QuizSubmitFlushDeps } from "./quizSubmitFlushContext";
import { flushPendingSubmissions, type FlushResult } from "./quizSubmitPersister";
import { backfillScoreCellsForQuiz, type BackfillResult } from "./quizSubmitScoreSync";
import { QuizSubmitFlushWorker } from "./quizSubmitWorker";

export type { QuizSubmitFlushDeps, FlushResult, BackfillResult };

const flushLockKey = () => cacheKey("quiz", "submit", "flush", "lock");
const FLUSH_LOCK_TTL_S = 60;

export class QuizSubmitFlushService {
  private readonly worker: QuizSubmitFlushWorker;

  constructor(private readonly deps: QuizSubmitFlushDeps) {
    this.worker = new QuizSubmitFlushWorker(this, deps.logger);
  }

  async flushQuizSubmissions(waitForInFlight = false): Promise<FlushResult> {
    const valkey = getValkeyClient();
    const lockAcquired = await valkey.set(flushLockKey(), "1", "EX", FLUSH_LOCK_TTL_S, "NX");
    if (!lockAcquired) {
      if (!waitForInFlight) return { flushed: 0, skipped: 0 };
      for (let i = 0; i < 30; i++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const held = await valkey.exists(flushLockKey()).catch(() => 1);
        if (held === 0) break;
      }
      return { flushed: 0, skipped: 0 };
    }

    try {
      return await flushPendingSubmissions(valkey, this.deps);
    } finally {
      await valkey.del(flushLockKey()).catch(() => {});
    }
  }

  backfillScoreCellsForQuiz(quizId: number): Promise<BackfillResult> {
    return backfillScoreCellsForQuiz(quizId, this.deps);
  }

  startWorker(): void {
    this.worker.start();
  }

  stopWorker(): Promise<void> {
    return this.worker.stop();
  }
}
