import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import { SessionType } from "../../Domain/types";

const ENROLLMENT_TTL_S = 24 * 3600;
// Session meta (subjectId/sessionNumber) is immutable for a session's lifetime — the TTL only
// bounds Valkey memory, not correctness.
const SESSION_META_TTL_S = 12 * 3600;
const ASSISTANT_ACCESS_TTL_S = 6 * 3600;

const ASSISTANT_LOCK_TTL_S = 200 * 24 * 3600; // ~one academic year — outlives a single semester's attendance window

export const sessionScanKey = (sessionId: number) => cacheKey("session", "scan", sessionId);
export const enrollmentSetKey = (subjectId: number) => cacheKey("enrollment", subjectId);
export const sessionMetaKey = (sessionId: number) => cacheKey("session", "meta", sessionId);
export const assistantAccessKey = (assistantId: number, subjectId: number) =>
  cacheKey("subject", "assistant-access", subjectId, assistantId);
/** Tracks which assistant a student first scanned for a given (subject, sessionType) — first-scan-wins lock. */
export const attendanceAssistantLockKey = (studentId: number, subjectId: number, sessionType: SessionType) =>
  cacheKey("attendance", "assistant-lock", subjectId, sessionType, studentId);

/** Non-atomic read of the current lock (if any) — callers needing atomicity use the Lua scripts in attendanceScan.ts instead. */
export async function getAttendanceAssistantLock(studentId: number, subjectId: number, sessionType: SessionType): Promise<number | null> {
  try {
    const raw = await getValkeyClient().get(attendanceAssistantLockKey(studentId, subjectId, sessionType));
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

export { ASSISTANT_LOCK_TTL_S };

export interface SessionScanCache {
  token: string;
  previousTokens?: Record<string, number>;
  expiresAt: string;
  expiresAtUnix: number; // unix seconds — used by Lua atomic scan script
  subjectId: number;
  sessionNumber: number;
  sessionType: SessionType;
  assistantId: number;
}

// A decoded frame can reach the API just after rotation. The overlap is bounded and never
// extends the session expiry; revocation still deletes the entire scan key.
export const QR_ROTATION_GRACE_SECONDS = 10;

const ROTATE_SESSION_SCAN_SCRIPT = `
local next = cjson.decode(ARGV[1])
local now = tonumber(ARGV[2])
local previous = {}
local raw = redis.call('GET', KEYS[1])
if raw then
  local current = cjson.decode(raw)
  if current.previousTokens then
    for token, untilTime in pairs(current.previousTokens) do
      if tonumber(untilTime) >= now then previous[token] = untilTime end
    end
  end
  if current.token ~= next.token then previous[current.token] = now + tonumber(ARGV[3]) end
end
previous[ARGV[4]] = now + tonumber(ARGV[3])
previous[next.token] = nil
next.previousTokens = previous
redis.call('SET', KEYS[1], cjson.encode(next), 'EX', ARGV[5])
`;

export function matchesSessionQrToken(session: SessionScanCache, token: string, nowSeconds: number): boolean {
  return session.token === token || (session.previousTokens?.[token] ?? -1) >= nowSeconds;
}

export async function setSessionScanCache(
  sessionId: number,
  data: Omit<SessionScanCache, "expiresAtUnix" | "previousTokens">,
  previousToken?: string,
): Promise<void> {
  const expiresAtUnix = Math.floor(new Date(data.expiresAt).getTime() / 1000);
  const now = Math.floor(Date.now() / 1000);
  const ttl = Math.max(1, expiresAtUnix - now);
  const full: SessionScanCache = { ...data, expiresAtUnix };
  const client = getValkeyClient();
  if (previousToken && previousToken !== data.token) {
    await client.eval(ROTATE_SESSION_SCAN_SCRIPT, 1, sessionScanKey(sessionId),
      JSON.stringify(full), String(now), String(QR_ROTATION_GRACE_SECONDS), previousToken, String(ttl));
  } else {
    await client.setex(sessionScanKey(sessionId), ttl, JSON.stringify(full));
  }
}

export async function getSessionScanCache(sessionId: number): Promise<SessionScanCache | null> {
  try {
    const raw = await getValkeyClient().get(sessionScanKey(sessionId));
    if (!raw) return null;
    return JSON.parse(raw) as SessionScanCache;
  } catch {
    return null;
  }
}

export async function deleteSessionScanCache(sessionId: number): Promise<void> {
  try { await getValkeyClient().del(sessionScanKey(sessionId)); } catch { /* non-fatal */ }
}

export interface SessionMetaCache {
  subjectId: number;
  sessionNumber: number;
  sessionType: SessionType;
  assistantId: number;
}

export async function setSessionMetaCache(sessionId: number, data: SessionMetaCache): Promise<void> {
  await getValkeyClient().setex(sessionMetaKey(sessionId), SESSION_META_TTL_S, JSON.stringify(data));
}

export async function getSessionMetaCache(sessionId: number): Promise<SessionMetaCache | null> {
  try {
    const raw = await getValkeyClient().get(sessionMetaKey(sessionId));
    if (!raw) return null;
    return JSON.parse(raw) as SessionMetaCache;
  } catch {
    return null;
  }
}

/** Positive-only cache of "assistant has access to subject" — misses always re-check the DB. */
export async function isAssistantAccessCached(assistantId: number, subjectId: number): Promise<boolean> {
  try {
    return (await getValkeyClient().get(assistantAccessKey(assistantId, subjectId))) === "1";
  } catch {
    return false;
  }
}

export async function cacheAssistantAccess(assistantId: number, subjectId: number): Promise<void> {
  await getValkeyClient().setex(assistantAccessKey(assistantId, subjectId), ASSISTANT_ACCESS_TTL_S, "1");
}

/** Must run whenever an assistant loses access to a subject, or the 6h grant outlives the removal. */
export async function invalidateAssistantAccess(assistantId: number, subjectId: number): Promise<void> {
  await getValkeyClient().del(assistantAccessKey(assistantId, subjectId));
}

/** Throws on Valkey errors — callers use the failure to trigger their DB fallback. */
export async function enrollmentCacheExists(subjectId: number): Promise<boolean> {
  return (await getValkeyClient().exists(enrollmentSetKey(subjectId))) === 1;
}

export async function warmEnrollmentCache(subjectId: number, studentIds: number[]): Promise<void> {
  const key = enrollmentSetKey(subjectId);
  const valkey = getValkeyClient();
  if (studentIds.length === 0) {
    await valkey.setex(key, ENROLLMENT_TTL_S, "__empty__");
    return;
  }
  const pipeline = valkey.pipeline();
  pipeline.del(key);
  pipeline.sadd(key, ...studentIds.map(String));
  pipeline.expire(key, ENROLLMENT_TTL_S);
  await pipeline.exec();
}

export async function isEnrolledCached(studentId: number, subjectId: number): Promise<boolean | null> {
  try {
    const key = enrollmentSetKey(subjectId);
    const valkey = getValkeyClient();
    const [[, isMember], [, exists]] = await valkey.pipeline()
      .sismember(key, String(studentId))
      .exists(key)
      .exec() as [[null, number], [null, number]];
    if (isMember === 1) return true;
    if (!exists) return null;
    return false;
  } catch {
    return null;
  }
}

export async function addEnrolledStudent(studentId: number, subjectId: number): Promise<void> {
  try {
    const valkey = getValkeyClient();
    const key = enrollmentSetKey(subjectId);
    // Single round-trip: get both exists and type together
    const [[, exists], [, type]] = await valkey.pipeline()
      .exists(key)
      .type(key)
      .exec() as [[null, number], [null, string]];
    if (!exists) return;
    if (type !== "set") {
      await valkey.pipeline().del(key).sadd(key, String(studentId)).expire(key, ENROLLMENT_TTL_S).exec();
      return;
    }
    await valkey.pipeline().sadd(key, String(studentId)).expire(key, ENROLLMENT_TTL_S).exec();
  } catch { /* non-fatal */ }
}

export async function removeEnrolledStudent(studentId: number, subjectId: number): Promise<void> {
  try {
    const valkey = getValkeyClient();
    const key = enrollmentSetKey(subjectId);
    const type = await valkey.type(key);
    if (type !== "set") return;
    await valkey.srem(key, String(studentId));
  } catch { /* non-fatal */ }
}

export async function invalidateEnrollmentCache(subjectId: number): Promise<void> {
  try { await getValkeyClient().del(enrollmentSetKey(subjectId)); } catch { /* non-fatal */ }
}
