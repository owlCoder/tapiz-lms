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
export const CACHE_PREFIX = process.env.CACHE_PREFIX ?? `tapiz:${process.env.NODE_ENV ?? "dev"}`;
export const ATTENDANCE_FLUSH_INTERVAL_MS = getIntEnv("ATTENDANCE_FLUSH_INTERVAL_MS", 300000, 1000);
export const ATTENDANCE_FLUSH_THRESHOLD = getIntEnv("ATTENDANCE_FLUSH_THRESHOLD", 50, 1);
export const QUIZ_SUBMIT_FLUSH_INTERVAL_MS = getIntEnv("QUIZ_SUBMIT_FLUSH_INTERVAL_MS", 60000, 1000);
// Bounds the HiGHS MILP solve inside timetableGenerateVersion's single request/response cycle
// (no worker/job-queue — see apps/api/CLAUDE.md's Vercel Serverless Constraints). A smoke test
// with 7000 binary variables solved in ~150ms; this default leaves generous headroom while still
// returning well within a Vercel function's time budget for realistic faculty-sized inputs.
export const TIMETABLE_SOLVER_TIME_LIMIT_MS = getIntEnv("TIMETABLE_SOLVER_TIME_LIMIT_MS", 8000, 500);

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
