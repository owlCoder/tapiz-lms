/**
 * Outbound pacing for the batch send routes.
 *
 * Not request rate limiting: nothing here rejects or defers an incoming call. This only spaces out
 * messages the service has already been told to send, because a burst of ~100 messages hitting a
 * relay back-to-back from one connection is a textbook bulk-sender signature and costs the domain
 * reputation with the receiving side.
 */

/**
 * Why 150ms:
 *
 * The ceiling is set by the shorter of two budgets — the caller (`HttpEmailService`) aborts the
 * request at 120s, but this service's `vercel.json` declares no `maxDuration`, so the platform
 * default of 60s applies and is the real limit. A full batch is MAX_RECIPIENTS = 100, i.e. 99 gaps.
 *
 *   99 x 150ms = 14.85s of pacing, leaving ~45s of the 60s budget for the actual SMTP work
 *   (~450ms per message before the invocation is at risk).
 *
 * 400ms would spend 39.6s of a 60s budget on sleeping alone and leave only ~200ms per message,
 * which a real SMTP round trip routinely exceeds, so the batch would be killed mid-roster with no
 * response and the caller would record every recipient as UNKNOWN. 150ms keeps the headroom on the
 * side of delivery while still turning a burst into a paced stream. Tune with MAIL_SEND_DELAY_MS if
 * a specific relay wants slower.
 */
const DEFAULT_SEND_DELAY_MS = 150;

/**
 * Hard cap on the configured value. Above this, a full batch's pacing alone would eat the
 * invocation budget, so a mistyped env var degrades to "slow" rather than "batch never responds".
 */
const MAX_SEND_DELAY_MS = 400;

export function getSendDelayMs(): number {
  const raw = process.env.MAIL_SEND_DELAY_MS;
  if (raw === undefined || raw.trim() === "") return DEFAULT_SEND_DELAY_MS;

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return DEFAULT_SEND_DELAY_MS;

  return Math.min(parsed, MAX_SEND_DELAY_MS);
}

/**
 * Injectable so a test can assert the pacing without spending real wall time.
 */
export type SleepFn = (ms: number) => Promise<void>;

const realSleep: SleepFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Paces the gaps *between* sends. Call it at the top of each iteration: it is a no-op on the first
 * one, so a single-recipient batch never pays the delay and an N-recipient batch sleeps N-1 times
 * (never after the last message, where it would only delay the response).
 */
export function createSendThrottle(delayMs = getSendDelayMs(), sleep: SleepFn = realSleep) {
  let sentAny = false;

  return async function throttle(): Promise<void> {
    if (!sentAny) {
      sentAny = true;
      return;
    }
    if (delayMs > 0) await sleep(delayMs);
  };
}
