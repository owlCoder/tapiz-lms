import { waitUntil } from "@vercel/functions";
import { getAppLogger } from "../logging/appLogger";

/**
 * Run a non-critical async task without blocking the response.
 *
 * On Vercel, `waitUntil` keeps the invocation alive until the promise settles,
 * so the task is guaranteed to run even though the response has been sent.
 * On long-running Node (Docker), `waitUntil` is a no-op and the promise simply
 * runs in the background of the live process.
 */
export function runInBackground(label: string, task: Promise<unknown>): void {
  const guarded = task.catch((err) => {
    getAppLogger().error(`[Background] ${label} failed`, err);
  });
  waitUntil(guarded);
}
