import { getValkeyClient } from "./valkeyClient";
import { cacheKey } from "../../shared/cacheKey";
import { ATTENDANCE_FLUSH_THRESHOLD } from "../../shared/config";

export const FLUSH_THRESHOLD = ATTENDANCE_FLUSH_THRESHOLD;
const SESSION_BUFFER_TTL_S = 72 * 3600; // 72h — must outlive external cron delay + one failed flush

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
  | "not_enrolled"; // student not in enrollment set

// Single Lua round-trip for the entire scan hot-path:
//   KEYS[1] = session scan key           (session:scan:<sessionId>)
//   KEYS[2] = enrollment set key         (enrollment:<subjectId>)
//   KEYS[3] = pending key                (attendance:pending:<sessionId>:<studentId>)
//   KEYS[4] = dedup key                  (attendance:dedup:<sessionId>:<studentId>)
//   KEYS[5] = global sessions set key    (attendance:pending:sessions)
//   KEYS[6] = per-session pending set    (attendance:pending:keys:<sessionId>)
//   ARGV[1] = submitted token
//   ARGV[2] = studentId (string)
//   ARGV[3] = now (unix seconds, string)
//   ARGV[4] = serialised PendingAttendance JSON
//   ARGV[5] = pending TTL seconds
//   ARGV[6] = session_id (string)
//   ARGV[7] = "1" if enrollment key is populated, "0" to skip enrollment check
const ATOMIC_SCAN_SCRIPT = `
local sess_raw = redis.call('GET', KEYS[1])
if not sess_raw then return "no_session" end

local sess = cjson.decode(sess_raw)
if sess.token ~= ARGV[1] then return "bad_token" end
local expiresAtUnix = tonumber(sess.expiresAtUnix)
if not expiresAtUnix then return "expired" end
if expiresAtUnix < tonumber(ARGV[3]) then return "expired" end

if ARGV[7] == "1" then
  local enrolled = redis.call('SISMEMBER', KEYS[2], ARGV[2])
  if enrolled == 0 then return "not_enrolled" end
end

if redis.call('EXISTS', KEYS[4], KEYS[3]) > 0 then return "duplicate" end

local ttl = tonumber(ARGV[5])
redis.call('SET', KEYS[3], ARGV[4], 'EX', ttl)
redis.call('SADD', KEYS[5], ARGV[6])
redis.call('SADD', KEYS[6], KEYS[3])
redis.call('EXPIRE', KEYS[6], ttl)
return "ok"
`;

export interface AtomicScanParams {
  entry: PendingAttendance;
  token: string;
  sessionScanKey: string;
  enrollmentKey: string;
  enrollmentKeyPopulated: boolean;
  nowSeconds: number;
}

export async function atomicScan(p: AtomicScanParams): Promise<AtomicScanResult> {
  const valkey = getValkeyClient();
  const pk = pendingKey(p.entry.sessionId, p.entry.studentId);
  const dk = dedupKey(p.entry.sessionId, p.entry.studentId);
  const sk = sessionsSetKey();
  const psk = sessionPendingSetKey(p.entry.sessionId);
  const result = await valkey.eval(
    ATOMIC_SCAN_SCRIPT,
    6,
    p.sessionScanKey, p.enrollmentKey, pk, dk, sk, psk,
    p.token,
    String(p.entry.studentId),
    String(p.nowSeconds),
    JSON.stringify(p.entry),
    String(SESSION_BUFFER_TTL_S),
    String(p.entry.sessionId),
    p.enrollmentKeyPopulated ? "1" : "0",
  ) as string;
  return result as AtomicScanResult;
}

// Kept for the DB-fallback path only.
export async function hasPendingOrCommitted(sessionId: number, studentId: number): Promise<boolean> {
  const valkey = getValkeyClient();
  const results = await valkey.mget(pendingKey(sessionId, studentId), dedupKey(sessionId, studentId));
  return results[0] !== null || results[1] !== null;
}
