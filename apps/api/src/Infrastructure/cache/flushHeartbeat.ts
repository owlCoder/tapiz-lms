import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";

// Heartbeat keys record when each flush worker last completed successfully.
// Pending-buffer keys live 72h — if a heartbeat is older than that minus margin,
// the external cron is broken and buffered data is at risk of silent expiry.
const HEARTBEAT_TTL_S = 7 * 24 * 3600;

export type FlushWorker = "attendance" | "quiz-submit";

const heartbeatKey = (worker: FlushWorker) => cacheKey("flush", "last-run", worker);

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
