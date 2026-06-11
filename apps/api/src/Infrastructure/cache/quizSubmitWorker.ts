import { QUIZ_SUBMIT_FLUSH_INTERVAL_MS } from "../../shared/config";
import { withTimeout } from "../../shared/withTimeout";
import { getFlushLogger } from "./quizSubmitFlushContext";
import { flushQuizSubmissions } from "./quizSubmitFlush";

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushRunning = false;

export function startQuizSubmitFlushWorker(): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    try { await withTimeout(flushQuizSubmissions(), 2 * QUIZ_SUBMIT_FLUSH_INTERVAL_MS, "QuizSubmitBuffer flush"); }
    catch (err) { getFlushLogger().error("QuizSubmitBuffer worker error", err); }
    finally { flushRunning = false; }
  }, QUIZ_SUBMIT_FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();
  getFlushLogger().info(`QuizSubmitBuffer worker started (${QUIZ_SUBMIT_FLUSH_INTERVAL_MS / 1000}s)`);
}

export async function stopQuizSubmitFlushWorker(): Promise<void> {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  try { await flushQuizSubmissions(); getFlushLogger().info("QuizSubmitBuffer final flush done"); }
  catch (err) { getFlushLogger().error("QuizSubmitBuffer final flush error", err); }
}
