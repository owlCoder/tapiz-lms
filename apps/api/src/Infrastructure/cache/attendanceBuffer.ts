import { sql } from "drizzle-orm";
import type Redis from "ioredis";
import { getValkeyClient } from "./valkeyClient";
import type { Db } from "../db/index";
import type { ILogger } from "../../Domain/ports/ILogger";
import { ATTENDANCE_FLUSH_INTERVAL_MS, ATTENDANCE_FLUSH_THRESHOLD } from "../../shared/config";
import { cacheKey } from "../../shared/cacheKey";
import { getAppLogger } from "../logging/appLogger";

let attendanceDb: Db | null = null;
let attendanceLogger: ILogger | null = null;

export const FLUSH_INTERVAL_MS = ATTENDANCE_FLUSH_INTERVAL_MS;
export const FLUSH_THRESHOLD = ATTENDANCE_FLUSH_THRESHOLD;
const SESSION_BUFFER_TTL_S = 1800;
const DEDUP_TTL_S = 6 * 3600;

function logger(): ILogger {
  return attendanceLogger ?? getAppLogger();
}

function getDbOrThrow(): Db {
  if (!attendanceDb) throw new Error("Attendance buffer is not configured");
  return attendanceDb;
}

export function configureAttendanceBuffer(deps: { db: Db; logger: ILogger }): void {
  attendanceDb = deps.db;
  attendanceLogger = deps.logger;
}

export const pendingKey = (sessionId: number, studentId: number) => cacheKey("attendance", "pending", sessionId, studentId);
export const sessionsSetKey = () => cacheKey("attendance", "pending", "sessions");
// Tracks all pending keys for a session — avoids O(N) SCAN on flush.
export const sessionPendingSetKey = (sessionId: number) => cacheKey("attendance", "pending", "keys", sessionId);
export const dedupKey = (sessionId: number, studentId: number) => cacheKey("attendance", "dedup", sessionId, studentId);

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
//   ARGV[6] = dedup TTL seconds
//   ARGV[7] = session_id (string)
//   ARGV[8] = "1" if enrollment key is populated, "0" to skip enrollment check
const ATOMIC_SCAN_SCRIPT = `
local sess_raw = redis.call('GET', KEYS[1])
if not sess_raw then return "no_session" end

local sess = cjson.decode(sess_raw)
if sess.token ~= ARGV[1] then return "bad_token" end
local expiresAtUnix = tonumber(sess.expiresAtUnix)
if not expiresAtUnix then return "expired" end
if expiresAtUnix < tonumber(ARGV[3]) then return "expired" end

if ARGV[8] == "1" then
  local enrolled = redis.call('SISMEMBER', KEYS[2], ARGV[2])
  if enrolled == 0 then return "not_enrolled" end
end

if redis.call('EXISTS', KEYS[4]) == 1 then return "duplicate" end
if redis.call('EXISTS', KEYS[3]) == 1 then return "duplicate" end

local ttl = tonumber(ARGV[5])
redis.call('SET', KEYS[3], ARGV[4], 'EX', ttl)
redis.call('SADD', KEYS[5], ARGV[7])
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
    String(DEDUP_TTL_S),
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

const flushLockKey = (sessionId: number) => cacheKey("attendance", "flush", "lock", sessionId);
const FLUSH_LOCK_TTL_S = 30;

export async function flushForSession(sessionId: number): Promise<{ flushed: number; skipped: number }> {
  const valkey = getValkeyClient();

  // Only one flush runs at a time per session — prevents 200 concurrent scan/flush storms.
  const lockAcquired = await valkey.set(flushLockKey(sessionId), "1", "EX", FLUSH_LOCK_TTL_S, "NX");
  if (!lockAcquired) return { flushed: 0, skipped: 0 };

  try {
    return await _doFlushForSession(sessionId, valkey);
  } finally {
    await valkey.del(flushLockKey(sessionId)).catch(() => {});
  }
}

async function _doFlushForSession(sessionId: number, valkey: Redis): Promise<{ flushed: number; skipped: number }> {
  // SMEMBERS on the per-session pending set: O(N students) in one round-trip,
  // vs iterative SCAN which is O(total keys in Valkey). Much faster at scale.
  const psk = sessionPendingSetKey(sessionId);
  const keys = await valkey.smembers(psk);

  if (keys.length === 0) {
    await Promise.all([
      valkey.srem(sessionsSetKey(), String(sessionId)),
      valkey.del(psk),
    ]);
    return { flushed: 0, skipped: 0 };
  }

  const rawValues = await Promise.all(keys.map((k) => valkey.getdel(k)));
  const entries: PendingAttendance[] = rawValues
    .filter((v): v is string => v !== null)
    .map((v) => JSON.parse(v));

  if (entries.length === 0) {
    await valkey.srem(sessionsSetKey(), String(sessionId));
    return { flushed: 0, skipped: 0 };
  }

  let flushed = 0;
  let skipped = 0;

  try {
    const result = await getDbOrThrow().execute(
      sql`INSERT INTO attendances (student_id, session_id, "recordedAt")
          SELECT v.student_id::int, v.session_id::int, v.recorded_at::timestamptz
          FROM jsonb_to_recordset(${JSON.stringify(entries.map(e => ({ student_id: e.studentId, session_id: e.sessionId, recorded_at: e.recordedAt })))}::jsonb)
            AS v(student_id int, session_id int, recorded_at text)
          ON CONFLICT (student_id, session_id) DO NOTHING
          RETURNING id`,
    );
    flushed = result.rows.length;
    skipped = entries.length - flushed;

    const pipeline = valkey.pipeline();
    for (const entry of entries) {
      pipeline.set(dedupKey(entry.sessionId, entry.studentId), "1", "EX", DEDUP_TTL_S);
    }
    pipeline.del(psk);
    pipeline.srem(sessionsSetKey(), String(sessionId));
    await pipeline.exec();
  } catch (err) {
    // Restore pending keys AND per-session set so next flush can retry.
    const pipeline = valkey.pipeline();
    for (const entry of entries) {
      const pk = pendingKey(entry.sessionId, entry.studentId);
      pipeline.set(pk, JSON.stringify(entry), "EX", SESSION_BUFFER_TTL_S, "NX");
      pipeline.sadd(sessionPendingSetKey(entry.sessionId), pk);
      pipeline.expire(sessionPendingSetKey(entry.sessionId), SESSION_BUFFER_TTL_S);
    }
    if (entries.length > 0) {
      pipeline.sadd(sessionsSetKey(), String(sessionId));
    }
    await pipeline.exec();
    throw err;
  }

  return { flushed, skipped };
}

export async function pendingCountForSession(sessionId: number): Promise<number> {
  try {
    return await getValkeyClient().scard(sessionPendingSetKey(sessionId));
  } catch {
    return 0;
  }
}

export async function flushAll(): Promise<void> {
  const valkey = getValkeyClient();
  let sessionIds: string[];
  try {
    sessionIds = await valkey.smembers(sessionsSetKey());
  } catch {
    return;
  }
  if (sessionIds.length === 0) return;

  const results = await Promise.allSettled(sessionIds.map((id) => flushForSession(parseInt(id))));

  let totalFlushed = 0;
  let errors = 0;
  for (const r of results) {
    if (r.status === "fulfilled") totalFlushed += r.value.flushed;
    else errors++;
  }
  if (totalFlushed > 0 || errors > 0) {
    logger().info(`AttendanceBuffer flush: flushed=${totalFlushed} errors=${errors}`);
  }
}

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushRunning = false;

export function startAttendanceFlushWorker(): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    try { await flushAll(); } catch (err) { logger().error("AttendanceBuffer error", err); }
    finally { flushRunning = false; }
  }, FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();
  logger().info(`AttendanceBuffer worker started (${FLUSH_INTERVAL_MS / 1000}s)`);
}

export async function stopAttendanceFlushWorker(): Promise<void> {
  if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  try { await flushAll(); logger().info("AttendanceBuffer final flush done"); }
  catch (err) { logger().error("AttendanceBuffer final flush error", err); }
}
