import { getValkeyClient } from "./valkeyClient";
import { runInBackground } from "../background/backgroundTask";

/** Long enough to cover the wait plus one flush; a frozen owner's claim expires on its own. */
const CLAIM_TTL_S = 60;
const MAX_PASSES = 5;

/**
 * Commits write-behind data (QR scans, quiz submissions) to MySQL within seconds of the write
 * instead of waiting for a threshold or an external cron, which is what left data sitting in
 * Valkey for hours on Vercel.
 *
 * Called after every buffered write. Only the caller that claims `claimKey` waits `delayMs` (so a
 * burst becomes one batch insert) and flushes; everyone else returns after one SET NX. The owner
 * releases the claim BEFORE re-checking `pending`, so a write that arrived while it held the claim
 * is either seen by that check or able to claim on its own: nothing waits for the cron. Runs
 * through `runInBackground`, i.e. Vercel `waitUntil`, so the flush completes after the response.
 * The external cron and in-process workers stay as the safety net.
 */
export function scheduleWriteBehindFlush(params: {
  label: string;
  claimKey: string;
  delayMs: number;
  flush: () => Promise<unknown>;
  pending: () => Promise<number>;
}): void {
  runInBackground(params.label, (async () => {
    const valkey = getValkeyClient();
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      const claimed = await valkey.set(params.claimKey, "1", "EX", CLAIM_TTL_S, "NX");
      if (!claimed) return;
      try {
        await new Promise((resolve) => setTimeout(resolve, params.delayMs));
        await params.flush();
      } finally {
        await valkey.del(params.claimKey).catch(() => {});
      }
      if (await params.pending() === 0) return;
    }
  })());
}
