import { waitUntil } from "@vercel/functions";
import { getAppLogger } from "../logging/appLogger";

const activeTasks = new Set<Promise<void>>();

/**
 * Run a non-critical async task without blocking the response.
 *
 * On Vercel, `waitUntil` keeps the invocation alive until the promise settles,
 * so the task is guaranteed to run even though the response has been sent.
 * On long-running Node (Docker), `waitUntil` is a no-op and the promise simply
 * runs in the background of the live process.
 */
export function runInBackground(label: string, task: Promise<unknown>): void {
  const guarded = task
    .then(() => undefined)
    .catch((err) => {
      getAppLogger().error(`[Background] ${label} failed`, err);
    })
    .finally(() => {
      activeTasks.delete(guarded);
    });
  activeTasks.add(guarded);
  waitUntil(guarded);
}

/** Allow the standalone server to finish accepted background work before DB/cache shutdown. */
export async function drainBackgroundTasks(timeoutMs = 15_000): Promise<void> {
  const pending = [...activeTasks];
  if (pending.length === 0) return;

  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.allSettled(pending).then(() => undefined),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, timeoutMs);
      timer.unref?.();
    }),
  ]);
  if (timer) clearTimeout(timer);
}
