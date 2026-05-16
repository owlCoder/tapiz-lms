import { sql } from "drizzle-orm";
import type Redis from "ioredis";
import { db } from "../db/index";
import { getValkeyClient } from "./valkeyClient";

export const FLUSH_INTERVAL_MS = parseInt(process.env.ATTENDANCE_FLUSH_INTERVAL_MS ?? "300000");
const SESSION_BUFFER_TTL_S = 1800;
const DEDUP_TTL_S = 6 * 3600;

export const pendingKey = (sessionId: number, studentId: number) => `attendance:pending:${sessionId}:${studentId}`;
export const sessionsSetKey = () => `attendance:pending:sessions`;
export const dedupKey = (sessionId: number, studentId: number) => `attendance:dedup:${sessionId}:${studentId}`;

export interface PendingAttendance {
  sessionId: number;
  studentId: number;
  tokenAtScan: string;
  recordedAt: string;
}

// Atomically check for duplicate and buffer the scan in a single round-trip.
// Returns "ok", "duplicate", or throws on Valkey error.
// Lua executes atomically on the Redis server — no TOCTOU race between
// hasPendingOrCommitted() and bufferScan() across concurrent requests.
const BUFFER_SCAN_SCRIPT = `
local pk = KEYS[1]
local dk = KEYS[2]
local sk = KEYS[3]
local payload = ARGV[1]
local ttl = tonumber(ARGV[2])
local dedup_ttl = tonumber(ARGV[3])
local session_id = ARGV[4]

if redis.call('EXISTS', dk) == 1 then return "duplicate" end
if redis.call('EXISTS', pk) == 1 then return "duplicate" end

redis.call('SET', pk, payload, 'EX', ttl)
redis.call('SADD', sk, session_id)
return "ok"
`;

export async function bufferScan(entry: PendingAttendance): Promise<"ok" | "duplicate"> {
  const valkey = getValkeyClient();
  const pk = pendingKey(entry.sessionId, entry.studentId);
  const dk = dedupKey(entry.sessionId, entry.studentId);
  const sk = sessionsSetKey();
  const result = await valkey.eval(
    BUFFER_SCAN_SCRIPT,
    3,
    pk, dk, sk,
    JSON.stringify(entry),
    String(SESSION_BUFFER_TTL_S),
    String(DEDUP_TTL_S),
    String(entry.sessionId),
  ) as string;
  return result === "ok" ? "ok" : "duplicate";
}

export async function hasPendingOrCommitted(sessionId: number, studentId: number): Promise<boolean> {
  const valkey = getValkeyClient();
  const results = await valkey.mget(pendingKey(sessionId, studentId), dedupKey(sessionId, studentId));
  return results[0] !== null || results[1] !== null;
}

const flushLockKey = (sessionId: number) => `attendance:flush:lock:${sessionId}`;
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
  const pattern = `attendance:pending:${sessionId}:*`;
  const keys: string[] = [];
  let cursor = "0";
  do {
    const [next, found] = await valkey.scan(cursor, "MATCH", pattern, "COUNT", 200);
    cursor = next;
    keys.push(...found);
  } while (cursor !== "0");

  if (keys.length === 0) {
    await valkey.srem(sessionsSetKey(), String(sessionId));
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
    const result = await db.execute(
      sql`INSERT INTO attendances (student_id, session_id, "recordedAt")
          SELECT v.student_id::int, v.session_id::int, v.recorded_at::timestamptz
          FROM jsonb_to_recordset(${JSON.stringify(entries.map(e => ({ student_id: e.studentId, session_id: e.sessionId, recorded_at: e.recordedAt })))}::jsonb)
            AS v(student_id int, session_id int, recorded_at text)
          ON CONFLICT (student_id, session_id) DO NOTHING
          RETURNING id`,
    );
    flushed = result.rows.length;
    skipped = entries.length - flushed;

    if (flushed > 0) {
      const pipeline = valkey.pipeline();
      for (const entry of entries) {
        pipeline.set(dedupKey(entry.sessionId, entry.studentId), "1", "EX", DEDUP_TTL_S);
      }
      await pipeline.exec();
    }
  } catch (err) {
    const pipeline = valkey.pipeline();
    for (const entry of entries) {
      pipeline.set(pendingKey(entry.sessionId, entry.studentId), JSON.stringify(entry), "EX", SESSION_BUFFER_TTL_S, "NX");
    }
    await pipeline.exec();
    throw err;
  }

  await valkey.srem(sessionsSetKey(), String(sessionId));
  return { flushed, skipped };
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
    console.log(`[AttendanceBuffer] flush: flushed=${totalFlushed} errors=${errors}`);
  }
}

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushRunning = false;

export function startAttendanceFlushWorker(): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    try { await flushAll(); } catch (err) { console.error("[AttendanceBuffer] error:", err); }
    finally { flushRunning = false; }
  }, FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();
  console.log(`[AttendanceBuffer] worker started (${FLUSH_INTERVAL_MS / 1000}s)`);
}

export async function stopAttendanceFlushWorker(): Promise<void> {
  if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  try { await flushAll(); console.log("[AttendanceBuffer] final flush done"); }
  catch (err) { console.error("[AttendanceBuffer] final flush error:", err); }
}
