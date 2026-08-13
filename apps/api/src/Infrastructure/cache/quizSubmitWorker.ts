import { QUIZ_SUBMIT_FLUSH_INTERVAL_MS } from "../../shared/config";
import { withTimeout } from "../../shared/withTimeout";
import type { ILogger } from "../../Domain/ports/ILogger";

export interface QuizSubmitFlushWorkerTarget {
  flushQuizSubmissions(): Promise<unknown>;
}

export class QuizSubmitFlushWorker {
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private flushRunning = false;

  constructor(
    private readonly target: QuizSubmitFlushWorkerTarget,
    private readonly logger: ILogger,
  ) {}

  start(): void {
    if (this.flushTimer) return;
    this.flushTimer = setInterval(async () => {
      if (this.flushRunning) return;
      this.flushRunning = true;
      try {
        await withTimeout(this.target.flushQuizSubmissions(), 2 * QUIZ_SUBMIT_FLUSH_INTERVAL_MS, "QuizSubmitBuffer flush");
      } catch (err) {
        this.logger.warn("QuizSubmitBuffer worker error (will retry next interval)", err);
      } finally {
        this.flushRunning = false;
      }
    }, QUIZ_SUBMIT_FLUSH_INTERVAL_MS);
    if (this.flushTimer.unref) this.flushTimer.unref();
    this.logger.info(`QuizSubmitBuffer worker started (${QUIZ_SUBMIT_FLUSH_INTERVAL_MS / 1000}s)`);
  }

  async stop(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    try {
      await this.target.flushQuizSubmissions();
      this.logger.info("QuizSubmitBuffer final flush done");
    } catch (err) {
      this.logger.error("QuizSubmitBuffer final flush error", err);
    }
  }
}
