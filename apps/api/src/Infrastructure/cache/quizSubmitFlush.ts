import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import type { QuizSubmitFlushDeps } from "./quizSubmitFlushContext";
import { flushPendingSubmissions, type FlushResult } from "./quizSubmitPersister";
import { backfillScoreCellsForQuiz, type BackfillResult } from "./quizSubmitScoreSync";
import { QuizSubmitFlushWorker } from "./quizSubmitWorker";
import { scheduleWriteBehindFlush } from "./writeBehindFlush";
import { pendingSubmitsSetKey } from "./quizSubmitBuffer";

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

  backfillScoreCellsForQuiz(quizId: number, options: { onlyEmpty?: boolean } = {}): Promise<BackfillResult> {
    return backfillScoreCellsForQuiz(quizId, this.deps, options);
  }

  startWorker(): void {
    this.worker.start();
  }

  stopWorker(): Promise<void> {
    return this.worker.stop();
  }
}

/** Wait after a submission before committing the buffer, so a burst becomes one batch. */
const SUBMIT_FLUSH_DELAY_MS = 2000;
let registeredFlush: QuizSubmitFlushService | null = null;

/** Wired once by the DI container; services built before it only need `flushQuizSubmissionsSoon`. */
export function registerQuizSubmitFlush(service: QuizSubmitFlushService): void {
  registeredFlush = service;
}

/** Commits buffered submissions seconds after they arrive (see writeBehindFlush.ts). */
export function flushQuizSubmissionsSoon(): void {
  const service = registeredFlush;
  if (!service) return;
  scheduleWriteBehindFlush({
    label: "quiz-submit-flush",
    claimKey: cacheKey("quiz", "submit", "flush", "due"),
    delayMs: SUBMIT_FLUSH_DELAY_MS,
    flush: () => service.flushQuizSubmissions(),
    pending: () => getValkeyClient().scard(pendingSubmitsSetKey()),
  });
}
