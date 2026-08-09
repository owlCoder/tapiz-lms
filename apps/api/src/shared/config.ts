function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env variable: ${name}`);
  return value;
}

function getIntEnv(name: string, fallback: number, min = 1): number {
  const parsed = Number.parseInt(process.env[name] ?? String(fallback), 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return parsed;
}

export const MAIL_SERVICE_URL = process.env.MAIL_SERVICE_URL ?? "";
export const STORAGE_SERVICE_URL = process.env.STORAGE_SERVICE_URL ?? "";
export const PDF_SERVICE_URL = process.env.PDF_SERVICE_URL ?? "";
export const EXCEL_SERVICE_URL = process.env.EXCEL_SERVICE_URL ?? "";
export const INTEGRATION_HEALTH_TIMEOUT_MS = getIntEnv("INTEGRATION_HEALTH_TIMEOUT_MS", 2_000, 100);
export const INTEGRATION_HEALTH_TTL_SECONDS = getIntEnv("INTEGRATION_HEALTH_TTL_SECONDS", 60, 1);

export const JWT_SECRET = getRequiredEnv("JWT_SECRET");
export const JWT_EXPIRY = process.env.JWT_EXPIRY ?? "8h";
// Access tokens stay short-lived. Mobile clients use the separately scoped
// refresh token to keep a session alive without carrying a multi-day API bearer.
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? (() => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing required env variable: JWT_REFRESH_SECRET");
  }
  return JWT_SECRET;
})();
export const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY ?? "7d";
// 10 rounds (OWASP minimum) keeps bcryptjs ~4x faster than 12. bcryptjs is synchronous and
// blocks the event loop, so under a login burst (e.g. exam start) lower cost avoids stalling
// all other requests. Existing $2a$12$ hashes stay valid — the cost is encoded per-hash.
export const SALT_ROUNDS = Math.max(10, getIntEnv("SALT_ROUNDS", 10, 10));
export const CLIENT_URL = process.env.CLIENT_URL ?? "";
export const QR_EXPIRY_SEC = getIntEnv("QR_EXPIRY_SECONDS", 300, 1);

// ── Rotating-QR cadence ───────────────────────────────────────────────────────
// How often the displayed QR token is replaced during a live session. This is the
// anti-sharing knob: a student who photographs the projected code and sends it to a
// friend only buys them the remainder of the current window.
//
// Default 30s exactly matches the value the web client hardcoded before this became
// configurable (`rolling-qr-card/constants.ts`'s ROLL_INTERVAL_MS = 30_000), so a
// subject that sets nothing keeps today's behaviour byte for byte.
export const QR_ROTATE_INTERVAL_SEC = getIntEnv("QR_ROTATE_INTERVAL_SECONDS", 30, 1);

// Bounds for the per-subject override. Enforced in Zod at the edge (subjectSchemas.ts)
// and re-clamped in the service, so neither a crafted request nor a stale row can push
// a room outside a usable range.
//
// MIN 10s: the client prefetches the next token ~3s before the countdown hits zero and a
// rotation is a full network round-trip; below ~10s the QR can be replaced while a phone
// camera is still focusing on it, so a large lecture hall would see legitimate scans fail.
// 10s is the shortest window that still leaves a real scan opportunity after the prefetch.
//
// MAX 300s: the QR must not outlive the session itself — QR_EXPIRY_SEC defaults to 300s and
// `sessions.qrExpiresAt` is what the scanner validates against, so a longer roll interval
// would mean the token never rotates before the session ends, silently degrading to a static
// code and defeating the anti-sharing purpose entirely.
export const QR_ROTATE_INTERVAL_MIN_SEC = 10;
export const QR_ROTATE_INTERVAL_MAX_SEC = 300;
export const CACHE_PREFIX = process.env.CACHE_PREFIX ?? `tapiz:${process.env.NODE_ENV ?? "dev"}`;
export const ATTENDANCE_FLUSH_INTERVAL_MS = getIntEnv("ATTENDANCE_FLUSH_INTERVAL_MS", 300000, 1000);
export const ATTENDANCE_FLUSH_THRESHOLD = getIntEnv("ATTENDANCE_FLUSH_THRESHOLD", 50, 1);
export const QUIZ_SUBMIT_FLUSH_INTERVAL_MS = getIntEnv("QUIZ_SUBMIT_FLUSH_INTERVAL_MS", 60000, 1000);
// Bounds the HiGHS MILP solve inside timetableGenerateVersion's single request/response cycle
// (no worker/job-queue — see apps/api/CLAUDE.md's Vercel Serverless Constraints). A smoke test
// with 7000 binary variables solved in ~150ms; this default leaves generous headroom while still
// returning well within a Vercel function's time budget for realistic faculty-sized inputs.
/**
 * Solver budget for one generate request. 20s leaves ample headroom under `vercel.json`'s
 * `maxDuration: 60` (the pre-Fluid-compute Hobby ceiling) while giving HiGHS room on a full
 * semester — measured ~2s for 72 activities / 18k candidates, so this only binds on the largest
 * inputs, where a slightly-suboptimal-but-complete schedule beats a timeout.
 *
 * Raising `maxDuration` beyond 60 requires Fluid compute enabled on the Vercel project (Hobby then
 * allows 300s); this default deliberately does not assume it.
 */
export const TIMETABLE_SOLVER_TIME_LIMIT_MS = getIntEnv("TIMETABLE_SOLVER_TIME_LIMIT_MS", 20000, 500);

/**
 * WebAuthn / passkeys (#155).
 *
 * `WEBAUTHN_RP_ID` is the registrable domain a credential is bound to, and `WEBAUTHN_ORIGINS` the
 * exact origins allowed to use it. Both are read from the environment and never derived from the
 * request's Host header: a credential scoped to whatever host the caller claims would let an
 * attacker-controlled domain mint assertions the real site would then accept.
 *
 * The RP ID has no scheme and no port ("tapiz.rs", not "https://tapiz.rs"), and must be either the
 * origin's own domain or a registrable suffix of it. Localhost is the one exception the spec allows
 * over plain HTTP, so dev falls back to it.
 */
export const WEBAUTHN_RP_ID = process.env.WEBAUTHN_RP_ID ?? (() => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing required env variable: WEBAUTHN_RP_ID");
  }
  return "localhost";
})();

export const WEBAUTHN_RP_NAME = process.env.WEBAUTHN_RP_NAME ?? "Tapiz LMS";

/**
 * Comma-separated. Falls back to the CORS allowlist, which is already the set of origins this API
 * serves a browser UI to, so the two cannot drift apart by accident.
 */
export const WEBAUTHN_ORIGINS: string[] = (() => {
  const explicit = (process.env.WEBAUTHN_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (explicit.length > 0) return explicit;
  const fromClient = CLIENT_URL.split(",").map((s) => s.trim()).filter(Boolean);
  if (fromClient.length > 0) return fromClient;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing required env variable: WEBAUTHN_ORIGINS (or CLIENT_URL)");
  }
  return ["http://localhost:5173"];
})();

/** Registration/authentication challenges are single-use and short-lived. */
export const WEBAUTHN_CHALLENGE_TTL_SEC = getIntEnv("WEBAUTHN_CHALLENGE_TTL_SECONDS", 300, 30);

/** A person with more than a handful of keys is a support problem, not a use case. */
export const WEBAUTHN_MAX_CREDENTIALS = getIntEnv("WEBAUTHN_MAX_CREDENTIALS", 10, 1);

export const ALLOWED_STUDENT_EMAIL_SUFFIXES = (process.env.ALLOWED_STUDENT_EMAIL_SUFFIXES ?? "ac.rs,edu.rs")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

/**
 * CORS allowlist: the comma-separated CLIENT_URL origins plus the local dev
 * origins (only outside production). Empty array => reject all (CORS callback
 * returns null) so a missing CLIENT_URL never silently allows every origin.
 */
export function resolveAllowedOrigins(): string[] {
  const configured = CLIENT_URL.split(",").map((url) => url.trim()).filter(Boolean);
  const devOrigins = process.env.NODE_ENV !== "production"
    ? ["http://localhost:3000", "http://localhost:5173"]
    : [];
  return [...configured, ...devOrigins];
}
