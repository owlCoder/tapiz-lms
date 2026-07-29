/**
 * Fallback roll cadence, used only if the API response somehow omits
 * `rotateIntervalSeconds` (e.g. a stale cached payload from before the field existed).
 * The server now resolves the effective interval per subject and sends it on every QR
 * payload; this value matches the old hardcoded default so the fallback is a no-op.
 */
export const DEFAULT_ROLL_INTERVAL_MS = 30_000;
export const PREFETCH_MS = 3_000;
