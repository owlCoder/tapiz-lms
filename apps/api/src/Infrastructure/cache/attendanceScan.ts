import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import { attendanceAssistantLockKey, ASSISTANT_LOCK_TTL_S } from "./scanCache";
import { SessionType } from "../../Domain/types";

// Accepted scans never expire: a pending entry is removed only after the flush has committed it to
// MySQL. A TTL here would silently drop attendance when the flush is broken for long enough; with
// `noeviction` Valkey refuses new writes instead, and the scan falls back to the DB path.

export const pendingKey        = (sessionId: number, studentId: number) => cacheKey("attendance", "pending", sessionId, studentId);
export const sessionsSetKey    = () => cacheKey("attendance", "pending", "sessions");
// Tracks all pending keys for a session — avoids O(N) SCAN on flush.
export const sessionPendingSetKey = (sessionId: number) => cacheKey("attendance", "pending", "keys", sessionId);
export const dedupKey          = (sessionId: number, studentId: number) => cacheKey("attendance", "dedup", sessionId, studentId);

export interface PendingAttendance {
  sessionId: number;
  studentId: number;
  tokenAtScan: string;
  recordedAt: string;
}

export type AtomicScanResult =
  | "ok"
  | "duplicate"
  | "no_session"    // session key missing from cache — caller must fall back to DB
  | "expired"       // QR token has expired
  | "bad_token"     // token mismatch
  | "not_enrolled"  // student not in enrollment set
  | "locked_to_other_assistant"; // student already attends this (subject, sessionType) under a different assistant

// Single Lua round-trip for the entire scan hot-path:
//   KEYS[1] = session scan key           (session:scan:<sessionId>)
//   KEYS[2] = enrollment set key         (enrollment:<subjectId>)
//   KEYS[3] = pending key                (attendance:pending:<sessionId>:<studentId>)
//   KEYS[4] = dedup key                  (attendance:dedup:<sessionId>:<studentId>)
//   KEYS[5] = global sessions set key    (attendance:pending:sessions)
//   KEYS[6] = per-session pending set    (attendance:pending:keys:<sessionId>)
//   KEYS[7] = assistant lock key         (attendance:assistant-lock:<subjectId>:<sessionType>:<studentId>)
//   ARGV[1] = submitted token
//   ARGV[2] = studentId (string)
//   ARGV[3] = now (unix seconds, string)
//   ARGV[4] = serialised PendingAttendance JSON
//   ARGV[5] = unused (formerly the pending TTL; kept so argument positions stay stable)
//   ARGV[6] = session_id (string)
//   ARGV[7] = "1" if enrollment key is populated, "0" to skip enrollment check
//   ARGV[8] = this session's assistantId (string)
//   ARGV[9] = assistant lock TTL seconds
const ATOMIC_SCAN_SCRIPT = `
local sess_raw = redis.call('GET', KEYS[1])
if not sess_raw then return "no_session" end

local sess = cjson.decode(sess_raw)
local expiresAtUnix = tonumber(sess.expiresAtUnix)
if not expiresAtUnix then return "expired" end
if expiresAtUnix < tonumber(ARGV[3]) then return "expired" end
if sess.token ~= ARGV[1] then
  local previousUntil = sess.previousTokens and tonumber(sess.previousTokens[ARGV[1]])
  if not previousUntil or previousUntil < tonumber(ARGV[3]) then return "bad_token" end
end

if ARGV[7] == "1" then
  -- A subject with nobody enrolled is cached as a "__empty__" string; SISMEMBER on it is a
  -- WRONGTYPE error that would push every scan onto the DB fallback.
  if redis.call('TYPE', KEYS[2]).ok ~= 'set' then return "not_enrolled" end
  local enrolled = redis.call('SISMEMBER', KEYS[2], ARGV[2])
  if enrolled == 0 then return "not_enrolled" end
end

if redis.call('EXISTS', KEYS[4], KEYS[3]) > 0 then return "duplicate" end

local lockedAssistant = redis.call('GET', KEYS[7])
if lockedAssistant and lockedAssistant ~= ARGV[8] then return "locked_to_other_assistant" end

redis.call('SET', KEYS[3], ARGV[4])
redis.call('SADD', KEYS[5], ARGV[6])
redis.call('SADD', KEYS[6], KEYS[3])
if not lockedAssistant then
  redis.call('SET', KEYS[7], ARGV[8], 'EX', ARGV[9])
end
return "ok"
`;

export interface AtomicScanParams {
  entry: PendingAttendance;
  token: string;
  sessionScanKey: string;
  enrollmentKey: string;
  enrollmentKeyPopulated: boolean;
  nowSeconds: number;
  subjectId: number;
  sessionType: SessionType;
  assistantId: number;
}

export async function atomicScan(p: AtomicScanParams): Promise<AtomicScanResult> {
  const valkey = getValkeyClient();
  const pk = pendingKey(p.entry.sessionId, p.entry.studentId);
  const dk = dedupKey(p.entry.sessionId, p.entry.studentId);
  const sk = sessionsSetKey();
  const psk = sessionPendingSetKey(p.entry.sessionId);
  const lk = attendanceAssistantLockKey(p.entry.studentId, p.subjectId, p.sessionType);
  const result = await valkey.eval(
    ATOMIC_SCAN_SCRIPT,
    7,
    p.sessionScanKey, p.enrollmentKey, pk, dk, sk, psk, lk,
    p.token,
    String(p.entry.studentId),
    String(p.nowSeconds),
    JSON.stringify(p.entry),
    "0",
    String(p.entry.sessionId),
    p.enrollmentKeyPopulated ? "1" : "0",
    String(p.assistantId),
    String(ASSISTANT_LOCK_TTL_S),
  ) as string;
  return result as AtomicScanResult;
}

// Assistant-driven scan (assistant scans a student's personal QR). The assistant is already
// authorized for the session's subject before this runs, so there is no session-token/expiry
// gate — only the enrollment check (optional), dedup, assistant lock-in, and the buffered
// write, kept in one atomic Lua round-trip like the student self-scan above.
//   KEYS[1] = enrollment set key         (enrollment:<subjectId>)
//   KEYS[2] = pending key                (attendance:pending:<sessionId>:<studentId>)
//   KEYS[3] = dedup key                  (attendance:dedup:<sessionId>:<studentId>)
//   KEYS[4] = global sessions set key    (attendance:pending:sessions)
//   KEYS[5] = per-session pending set    (attendance:pending:keys:<sessionId>)
//   KEYS[6] = assistant lock key         (attendance:assistant-lock:<subjectId>:<sessionType>:<studentId>)
//   ARGV[1] = studentId (string)
//   ARGV[2] = serialised PendingAttendance JSON
//   ARGV[3] = unused (formerly the pending TTL; kept so argument positions stay stable)
//   ARGV[4] = session_id (string)
//   ARGV[5] = "1" if the enrollment set is populated and must be enforced
//   ARGV[6] = this session's assistantId (string)
//   ARGV[7] = assistant lock TTL seconds
const ASSISTANT_SCAN_SCRIPT = `
if ARGV[5] == "1" then
  if redis.call('TYPE', KEYS[1]).ok ~= 'set' then return "not_enrolled" end
  local enrolled = redis.call('SISMEMBER', KEYS[1], ARGV[1])
  if enrolled == 0 then return "not_enrolled" end
end

if redis.call('EXISTS', KEYS[3], KEYS[2]) > 0 then return "duplicate" end

local lockedAssistant = redis.call('GET', KEYS[6])
if lockedAssistant and lockedAssistant ~= ARGV[6] then return "locked_to_other_assistant" end

redis.call('SET', KEYS[2], ARGV[2])
redis.call('SADD', KEYS[4], ARGV[4])
redis.call('SADD', KEYS[5], KEYS[2])
if not lockedAssistant then
  redis.call('SET', KEYS[6], ARGV[6], 'EX', ARGV[7])
end
return "ok"
`;

export type AtomicAssistantScanResult = "ok" | "duplicate" | "not_enrolled" | "locked_to_other_assistant";

export interface AtomicAssistantScanParams {
  entry: PendingAttendance;
  enrollmentKey: string;
  enforceEnrollment: boolean;
  subjectId: number;
  sessionType: SessionType;
  assistantId: number;
}

export async function atomicAssistantScan(p: AtomicAssistantScanParams): Promise<AtomicAssistantScanResult> {
  const valkey = getValkeyClient();
  const lk = attendanceAssistantLockKey(p.entry.studentId, p.subjectId, p.sessionType);
  const result = await valkey.eval(
    ASSISTANT_SCAN_SCRIPT,
    6,
    p.enrollmentKey,
    pendingKey(p.entry.sessionId, p.entry.studentId),
    dedupKey(p.entry.sessionId, p.entry.studentId),
    sessionsSetKey(),
    sessionPendingSetKey(p.entry.sessionId),
    lk,
    String(p.entry.studentId),
    JSON.stringify(p.entry),
    "0",
    String(p.entry.sessionId),
    p.enforceEnrollment ? "1" : "0",
    String(p.assistantId),
    String(ASSISTANT_LOCK_TTL_S),
  ) as string;
  return result as AtomicAssistantScanResult;
}

// Kept for the DB-fallback path only.
export async function hasPendingOrCommitted(sessionId: number, studentId: number): Promise<boolean> {
  const valkey = getValkeyClient();
  const results = await valkey.mget(pendingKey(sessionId, studentId), dedupKey(sessionId, studentId));
  return results[0] !== null || results[1] !== null;
}
