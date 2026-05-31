import { sql } from "drizzle-orm";
import type Redis from "ioredis";
import { getValkeyClient } from "./valkeyClient";
import type { Db } from "../db/index";
import type { ILogger } from "../../Domain/ports/ILogger";
import { ATTENDANCE_FLUSH_INTERVAL_MS } from "../../shared/config";
import { getAppLogger } from "../logging/appLogger";
import {
  pendingKey,
  dedupKey,
  sessionsSetKey,
  sessionPendingSetKey,
  type PendingAttendance,
} from "./attendanceScan";
import { cacheKey } from "../../shared/cacheKey";

export const FLUSH_INTERVAL_MS = ATTENDANCE_FLUSH_INTERVAL_MS;

let attendanceDb: Db | null = null;
let attendanceLogger: ILogger | null = null;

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

  // Read without deleting — keys stay in Valkey until DB insert is confirmed.
  const rawValues = await valkey.mget(...keys);
  const entries: PendingAttendance[] = rawValues
    .filter((v): v is string => v !== null)
    .map((v) => JSON.parse(v));

  if (entries.length === 0) {
    await valkey.srem(sessionsSetKey(), String(sessionId));
    return { flushed: 0, skipped: 0 };
  }

  const result = await getDbOrThrow().execute(
    sql`INSERT INTO attendances (student_id, session_id, "recordedAt")
        SELECT v.student_id::int, v.session_id::int, v.recorded_at::timestamptz
        FROM jsonb_to_recordset(${JSON.stringify(entries.map(e => ({ student_id: e.studentId, session_id: e.sessionId, recorded_at: e.recordedAt })))}::jsonb)
          AS v(student_id int, session_id int, recorded_at text)
        ON CONFLICT (student_id, session_id) DO NOTHING
        RETURNING id`,
  );
  const flushed = result.rows.length;
  const skipped = entries.length - flushed;

  // DB insert confirmed — now safe to remove from Valkey.
  const pipeline = valkey.pipeline();
  for (const entry of entries) {
    pipeline.del(pendingKey(entry.sessionId, entry.studentId));
    pipeline.set(dedupKey(entry.sessionId, entry.studentId), "1", "EX", DEDUP_TTL_S);
  }
  pipeline.del(psk);
  pipeline.srem(sessionsSetKey(), String(sessionId));
  await pipeline.exec();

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
