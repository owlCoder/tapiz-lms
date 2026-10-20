import { sql } from "drizzle-orm";
import { attendances } from "../db/schema";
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
import { withTimeout } from "../../shared/withTimeout";
import { isForeignKeyError } from "../../shared/databaseErrors";
import { markFlushError, markFlushRun } from "./flushHeartbeat";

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

function parsePendingAttendance(raw: string): PendingAttendance | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const entry = value as Partial<PendingAttendance>;
    if (typeof entry.sessionId !== "number" || !Number.isInteger(entry.sessionId)) return null;
    if (typeof entry.studentId !== "number" || !Number.isInteger(entry.studentId)) return null;
    if (typeof entry.tokenAtScan !== "string" || typeof entry.recordedAt !== "string") return null;
    return {
      sessionId: entry.sessionId,
      studentId: entry.studentId,
      tokenAtScan: entry.tokenAtScan,
      recordedAt: entry.recordedAt,
    };
  } catch {
    return null;
  }
}

export function configureAttendanceBuffer(deps: { db: Db; logger: ILogger }): void {
  attendanceDb = deps.db;
  attendanceLogger = deps.logger;
}

const flushLockKey = (sessionId: number) => cacheKey("attendance", "flush", "lock", sessionId);
const FLUSH_LOCK_TTL_S = 30;

// Atomically remove the per-session pending set and unregister the session from the global set,
// but ONLY if the pending set is now empty. This prevents discarding concurrent scans that arrived
// after the SMEMBERS snapshot was taken (the race that caused ~60% attendance data loss).
//   KEYS[1] = sessionPendingSetKey(sessionId)
//   KEYS[2] = sessionsSetKey()
//   ARGV[1] = sessionId as string
const CONDITIONAL_SESSION_CLEANUP_SCRIPT = `
if redis.call('SCARD', KEYS[1]) == 0 then
  redis.call('DEL', KEYS[1])
  redis.call('SREM', KEYS[2], ARGV[1])
end
return 1
`;

async function cleanupSessionIfEmpty(valkey: Redis, sessionId: number): Promise<void> {
  await valkey
    .eval(CONDITIONAL_SESSION_CLEANUP_SCRIPT, 2, sessionPendingSetKey(sessionId), sessionsSetKey(), String(sessionId))
    .catch(() => {});
}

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
    // Nothing pending — conditionally clean up if empty (atomic, safe against concurrent scans).
    await cleanupSessionIfEmpty(valkey, sessionId);
    return { flushed: 0, skipped: 0 };
  }

  // Read without deleting — keys stay in Valkey until DB insert is confirmed.
  const rawValues = await valkey.mget(...keys);
  const entries: PendingAttendance[] = rawValues.flatMap((value) => {
    if (value === null) return [];
    const entry = parsePendingAttendance(value);
    if (!entry) {
      logger().warn("AttendanceBuffer ignored malformed pending entry");
      return [];
    }
    return [entry];
  });

  if (entries.length === 0) {
    // All individual keys expired between SMEMBERS and MGET — clean up the set atomically.
    // SREM each key from psk first (they no longer exist), then conditional session cleanup.
    const pipeline = valkey.pipeline();
    pipeline.srem(psk, ...keys);
    await pipeline.exec().catch(() => {});
    await cleanupSessionIfEmpty(valkey, sessionId);
    return { flushed: 0, skipped: 0 };
  }

  const { flushed, discarded } = await insertPending(entries);
  const skipped = entries.length - flushed;

  // DB insert confirmed — now safe to remove only the keys we flushed from Valkey.
  // Use SREM on individual keys (not DEL on the whole set) so any scans that arrived after
  // our SMEMBERS snapshot are preserved in psk and picked up by the next flush.
  const pipeline = valkey.pipeline();
  for (const entry of [...entries, ...discarded]) {
    pipeline.srem(psk, pendingKey(entry.sessionId, entry.studentId));
    pipeline.del(pendingKey(entry.sessionId, entry.studentId));
    pipeline.set(dedupKey(entry.sessionId, entry.studentId), "1", "EX", DEDUP_TTL_S);
  }
  await pipeline.exec();

  // Conditionally remove the session from the global set — only if psk is now empty.
  await cleanupSessionIfEmpty(valkey, sessionId);

  return { flushed, skipped };
}

async function insertRows(entries: PendingAttendance[]): Promise<number> {
  const result = await getDbOrThrow().insert(attendances).values(entries.map((entry) => ({
    student_id: entry.studentId,
    session_id: entry.sessionId,
    recordedAt: new Date(entry.recordedAt),
  }))).onDuplicateKeyUpdate({ set: { student_id: sql`student_id` } });
  return Number((result[0] as { affectedRows?: number }).affectedRows ?? 0);
}

/**
 * Commits a batch in one INSERT. If the batch hits a missing foreign key (the session or student
 * was deleted while the scan waited), retry row by row so only those rows are discarded; any other
 * error propagates and leaves every entry pending for the next run.
 */
async function insertPending(entries: PendingAttendance[]): Promise<{ flushed: number; discarded: PendingAttendance[] }> {
  try {
    return { flushed: await insertRows(entries), discarded: [] };
  } catch (error) {
    if (!isForeignKeyError(error)) throw error;
  }
  let flushed = 0;
  const discarded: PendingAttendance[] = [];
  for (const entry of entries) {
    try {
      flushed += await insertRows([entry]);
    } catch (error) {
      if (!isForeignKeyError(error)) throw error;
      discarded.push(entry);
    }
  }
  logger().warn("AttendanceBuffer discarded scans whose session or student no longer exists", { count: discarded.length });
  return { flushed, discarded };
}

export async function pendingCountForSession(sessionId: number): Promise<number> {
  try {
    return await getValkeyClient().scard(sessionPendingSetKey(sessionId));
  } catch {
    return 0;
  }
}

// Scan for pending attendance keys that are orphaned — i.e., the individual pending key still
// exists but is no longer registered in the per-session pending set.
// This happens when the old flush code deleted the whole per-session set instead of SREMing
// individual keys. Re-registers orphans so the next flushAll() can pick them up.
// SCAN is O(N over all Valkey keys) — only called from the external cron / manual flush (cold path).
async function recoverOrphanedPending(valkey: Redis): Promise<number> {
  const prefix = cacheKey("attendance", "pending");
  const pattern = `${prefix}:*`;
  const keysPrefix = cacheKey("attendance", "pending", "keys");
  const globalSessKey = sessionsSetKey();

  let cursor = "0";
  let recovered = 0;

  do {
    const [nextCursor, foundKeys] = await valkey.scan(cursor, "MATCH", pattern, "COUNT", 200);
    cursor = nextCursor;

    if (foundKeys.length === 0) continue;

    const pipeline = valkey.pipeline();
    for (const key of foundKeys) {
      // Skip the global sessions set itself
      if (key === globalSessKey) continue;
      // Skip per-session pending sets (attendance:pending:keys:<sessionId>)
      if (key.startsWith(`${keysPrefix}:`)) continue;

      // Remaining keys should be attendance:pending:<sessionId>:<studentId>
      const suffix = key.slice(prefix.length + 1);
      const parts = suffix.split(":");
      if (parts.length !== 2) continue;
      const sessionId = parseInt(parts[0], 10);
      const studentId = parseInt(parts[1], 10);
      if (!Number.isFinite(sessionId) || !Number.isFinite(studentId) || sessionId <= 0 || studentId <= 0) continue;

      const psk = sessionPendingSetKey(sessionId);
      // SADD is idempotent — if the key is already in psk this is a no-op.
      pipeline.sadd(psk, key);
      pipeline.sadd(globalSessKey, String(sessionId));
      recovered++;
    }

    if (recovered > 0) await pipeline.exec().catch(() => {});
  } while (cursor !== "0");

  return recovered;
}

export async function flushAll(): Promise<void> {
  const valkey = getValkeyClient();

  // Recover any orphaned pending keys from the pre-fix era before the normal flush.
  // This is a one-time cleanup that converges to a no-op once all old orphans have been re-queued.
  const recovered = await recoverOrphanedPending(valkey).catch(() => 0);
  if (recovered > 0) logger().info(`AttendanceBuffer orphan recovery: re-queued ${recovered} key(s)`);

  let sessionIds: string[];
  try {
    sessionIds = await valkey.smembers(sessionsSetKey());
  } catch {
    return;
  }
  if (sessionIds.length === 0) {
    // Nothing pending — still a successful run, so refresh the heartbeat.
    await markFlushRun("attendance");
    return;
  }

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
  // Heartbeat only on a fully successful run — a failing flush must read as
  // stale in /health, otherwise the monitoring it exists for has a blind spot.
  if (errors === 0) await markFlushRun("attendance");
  else await markFlushError("attendance", errors);
}

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushRunning = false;

export function startAttendanceFlushWorker(): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    // Watchdog: a hung flush must not leave flushRunning stuck forever.
    // Abandoning is safe — per-session flush locks prevent overlap and the
    // The insert is idempotent through a duplicate-key no-op, so the next tick retries.
    try { await withTimeout(flushAll(), 2 * FLUSH_INTERVAL_MS, "AttendanceBuffer flush"); }
    catch (err) { logger().error("AttendanceBuffer error", err); }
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
