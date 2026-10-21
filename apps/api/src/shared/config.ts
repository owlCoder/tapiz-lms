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
// 10 rounds (OWASP minimum) keeps hashing ~4x faster than 12, so lower cost still helps request
// latency under a login burst (e.g. exam start) even though native bcrypt's compare/hash run off
// the main thread (libuv threadpool), not on it. Existing $2a$12$ hashes stay valid — the cost is
// encoded per-hash.
export const SALT_ROUNDS = Math.max(10, getIntEnv("SALT_ROUNDS", 10, 10));
export const CLIENT_URL = process.env.CLIENT_URL ?? "";
/**
 * Public origin for outbound email links. CLIENT_URL is a comma-separated
 * allowlist for CORS/WebAuthn and cannot be used as a single navigable URL.
 */
export function resolvePublicClientUrl(clientUrl: string): string {
  return clientUrl.split(",").map((origin) => origin.trim()).find(Boolean)?.replace(/\/+$/, "") ?? "";
}
export const PUBLIC_CLIENT_URL = resolvePublicClientUrl(CLIENT_URL);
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
/** Wait after a scan before committing the session's buffered scans, so a burst becomes one insert. */
export const ATTENDANCE_FLUSH_DELAY_MS = getIntEnv("ATTENDANCE_FLUSH_DELAY_MS", 2000, 0);
export const QUIZ_SUBMIT_FLUSH_INTERVAL_MS = getIntEnv("QUIZ_SUBMIT_FLUSH_INTERVAL_MS", 60000, 1000);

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

// ── Seasonal dual-runtime ownership (VPS ⇄ Vercel/Aiven) ──────────────────────
//
// Exactly one runtime is ever allowed to accept mutations. RUNTIME_KIND says what
// this process *is*; ACTIVE_WRITE_RUNTIME says which kind currently owns writes.
// This process is write-authoritative only when both are set, valid, and equal.
//
// Deliberately fail-closed, with one carve-out: in non-production, if BOTH vars
// are completely absent, treat the process as write-authoritative so existing
// `npm run dev`/tests keep working unmodified (they were never gated before).
// Every other combination — production with anything missing/invalid, or
// non-production with only one var set or an invalid value — is standby. A
// partially-set local env is treated as a misconfiguration to catch, not
// silently defaulted to "safe" dev mode.
export type RuntimeKind = "vps" | "serverless";

const RUNTIME_KINDS = ["vps", "serverless"] as const;

function getEnumEnv<T extends string>(env: NodeJS.ProcessEnv, name: string, allowed: readonly T[]): T | null {
  const raw = env[name]?.trim();
  if (!raw) return null;
  return (allowed as readonly string[]).includes(raw) ? (raw as T) : null;
}

export interface RuntimeOwnership {
  runtimeKind: RuntimeKind | null;
  activeWriteRuntime: RuntimeKind | null;
  isWriteAuthoritative: boolean;
}

export function resolveRuntimeOwnership(env: NodeJS.ProcessEnv = process.env): RuntimeOwnership {
  const runtimeKind = getEnumEnv(env, "RUNTIME_KIND", RUNTIME_KINDS);
  const activeWriteRuntime = getEnumEnv(env, "ACTIVE_WRITE_RUNTIME", RUNTIME_KINDS);
  const isProd = env.NODE_ENV === "production";
  const bothUnset = env.RUNTIME_KIND === undefined && env.ACTIVE_WRITE_RUNTIME === undefined;

  const isWriteAuthoritative = !isProd && bothUnset
    ? true
    : runtimeKind !== null && activeWriteRuntime !== null && runtimeKind === activeWriteRuntime;

  return { runtimeKind, activeWriteRuntime, isWriteAuthoritative };
}

export const RUNTIME_OWNERSHIP = resolveRuntimeOwnership();
export const RUNTIME_KIND = RUNTIME_OWNERSHIP.runtimeKind;
export const ACTIVE_WRITE_RUNTIME = RUNTIME_OWNERSHIP.activeWriteRuntime;
export const IS_WRITE_AUTHORITATIVE = RUNTIME_OWNERSHIP.isWriteAuthoritative;

export function shouldStartBackgroundWorkers(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.DISABLE_BACKGROUND_WORKERS !== "true" && resolveRuntimeOwnership(env).isWriteAuthoritative;
}

// ── Cutover write-freeze ───────────────────────────────────────────────────────
//
// Independent of runtime ownership. Used only during an active seasonal cutover
// to pause new HTTP-originated mutations on the *currently authoritative*
// runtime long enough to drain pending writes and reach a clean replication
// barrier, before ownership is flipped. Never TTL-based, never mutable via an
// API endpoint — flipped only by editing deploy env and redeploying/restarting,
// same operational mechanism as RUNTIME_KIND/ACTIVE_WRITE_RUNTIME. Meaningless
// on a standby runtime (the ownership gate already blocks everything there).
export function resolveCutoverFreeze(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.CUTOVER_WRITE_FREEZE === "true";
}

export const CUTOVER_WRITE_FREEZE = resolveCutoverFreeze();
