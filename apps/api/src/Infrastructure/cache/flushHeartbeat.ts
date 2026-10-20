import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";

// Heartbeat keys record when each flush worker last completed successfully; error keys record the
// last failed run. Pending attendance never expires, so a stale heartbeat means data is waiting,
// not lost — it is surfaced in /health and in the session buffer status.
const HEARTBEAT_TTL_S = 7 * 24 * 3600;

export type FlushWorker = "attendance" | "quiz-submit";

const heartbeatKey = (worker: FlushWorker) => cacheKey("flush", "last-run", worker);
const errorKey = (worker: FlushWorker) => cacheKey("flush", "last-error", worker);

export async function markFlushError(worker: FlushWorker, failedSessions: number): Promise<void> {
  await getValkeyClient()
    .set(errorKey(worker), JSON.stringify({ at: new Date().toISOString(), failedSessions }), "EX", HEARTBEAT_TTL_S)
    .catch(() => {});
}

export interface FlushStatus {
  lastSuccessAt: string | null;
  /** Only set while the most recent run failed (the error is newer than the last success). */
  lastError: { at: string; failedSessions: number } | null;
}

export async function getFlushStatus(worker: FlushWorker): Promise<FlushStatus> {
  const [success, error] = await getValkeyClient().mget(heartbeatKey(worker), errorKey(worker));
  let lastError: FlushStatus["lastError"] = null;
  try {
    const parsed = error ? JSON.parse(error) as { at?: unknown; failedSessions?: unknown } : null;
    if (parsed && typeof parsed.at === "string" && typeof parsed.failedSessions === "number" && (!success || parsed.at > success)) {
      lastError = { at: parsed.at, failedSessions: parsed.failedSessions };
    }
  } catch { /* a malformed marker is treated as no error */ }
  return { lastSuccessAt: success, lastError };
}

export async function markFlushRun(worker: FlushWorker): Promise<void> {
  await getValkeyClient()
    .set(heartbeatKey(worker), new Date().toISOString(), "EX", HEARTBEAT_TTL_S)
    .catch(() => {}); // best-effort — never fail a flush over the heartbeat
}

export async function getFlushHeartbeats(): Promise<Record<FlushWorker, string | null>> {
  const workers: FlushWorker[] = ["attendance", "quiz-submit"];
  try {
    const values = await getValkeyClient().mget(...workers.map(heartbeatKey));
    return { attendance: values[0], "quiz-submit": values[1] };
  } catch {
    return { attendance: null, "quiz-submit": null };
  }
}
