import { DataSource } from "typeorm";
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

export async function bufferScan(entry: PendingAttendance): Promise<"ok" | "duplicate"> {
  const valkey = getValkeyClient();
  const pk = pendingKey(entry.sessionId, entry.studentId);
  const dk = dedupKey(entry.sessionId, entry.studentId);
  const [pkSet, dkExists] = await Promise.all([
    valkey.set(pk, JSON.stringify(entry), "EX", SESSION_BUFFER_TTL_S, "NX"),
    valkey.exists(dk),
  ]);
  if (!pkSet || dkExists) return "duplicate";
  await valkey.sadd(sessionsSetKey(), String(entry.sessionId));
  return "ok";
}

export async function hasPendingOrCommitted(sessionId: number, studentId: number): Promise<boolean> {
  const valkey = getValkeyClient();
  const [pending, deduped] = await Promise.all([
    valkey.exists(pendingKey(sessionId, studentId)),
    valkey.exists(dedupKey(sessionId, studentId)),
  ]);
  return pending > 0 || deduped > 0;
}

export async function flushForSession(sessionId: number, dataSource: DataSource): Promise<{ flushed: number; skipped: number }> {
  const valkey = getValkeyClient();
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
    const result = await dataSource.query<{ id: number }[]>(
      `INSERT INTO attendances (student_id, session_id, "recordedAt")
       SELECT v.student_id::int, v.session_id::int, v.recorded_at::timestamptz
       FROM jsonb_to_recordset($1::jsonb) AS v(student_id int, session_id int, recorded_at text)
       ON CONFLICT (student_id, session_id) DO NOTHING
       RETURNING id`,
      [JSON.stringify(entries.map((e) => ({ student_id: e.studentId, session_id: e.sessionId, recorded_at: e.recordedAt })))],
    );
    flushed = result.length;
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

export async function flushAll(dataSource: DataSource): Promise<void> {
  const valkey = getValkeyClient();
  let sessionIds: string[];
  try {
    sessionIds = await valkey.smembers(sessionsSetKey());
  } catch {
    return;
  }
  if (sessionIds.length === 0) return;

  const results = await Promise.allSettled(
    sessionIds.map((id) => flushForSession(parseInt(id), dataSource)),
  );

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

export function startAttendanceFlushWorker(dataSource: DataSource): void {
  if (flushTimer) return;
  flushTimer = setInterval(async () => {
    if (flushRunning) return;
    flushRunning = true;
    try { await flushAll(dataSource); } catch (err) { console.error("[AttendanceBuffer] error:", err); }
    finally { flushRunning = false; }
  }, FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();
  console.log(`[AttendanceBuffer] worker started (${FLUSH_INTERVAL_MS / 1000}s)`);
}

export async function stopAttendanceFlushWorker(dataSource: DataSource): Promise<void> {
  if (flushTimer) { clearInterval(flushTimer); flushTimer = null; }
  try { await flushAll(dataSource); console.log("[AttendanceBuffer] final flush done"); }
  catch (err) { console.error("[AttendanceBuffer] final flush error:", err); }
}
