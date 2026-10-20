import { z } from "zod";
import { getReadyValkeyClient } from "./valkeyClient";
import { sessionPendingSetKey } from "./attendanceScan";
import type { PendingRosterScan, SessionBufferStatus } from "../../Domain/dto/attendance/SessionRosterEntry";
import { getFlushStatus } from "./flushHeartbeat";

const pendingSchema = z.object({ sessionId: z.int().positive(), studentId: z.int().positive(), recordedAt: z.iso.datetime() });

/** Read-only overlay of accepted scans before the normal batched DB flush. No SCAN or writes. */
export async function readPendingRoster(sessionId: number): Promise<PendingRosterScan[]> {
  const client = await getReadyValkeyClient();
  const keys = await client.smembers(sessionPendingSetKey(sessionId));
  if (!keys.length) return [];
  const result: PendingRosterScan[] = [];
  // Bound MGET payloads; never fan out into a request per student.
  for (let i = 0; i < keys.length; i += 500) {
    const values = await client.mget(...keys.slice(i, i + 500));
    for (const raw of values) {
      if (!raw) continue;
      try {
        const parsed = pendingSchema.safeParse(JSON.parse(raw));
        if (parsed.success && parsed.data.sessionId === sessionId) result.push(parsed.data);
      } catch { /* malformed entries never become attendance */ }
    }
  }
  return result;
}

/** Pending count, oldest pending scan and flush health for one session's buffer. */
export async function readSessionBufferStatus(sessionId: number): Promise<SessionBufferStatus> {
  try {
    const [pending, flush] = await Promise.all([readPendingRoster(sessionId), getFlushStatus("attendance")]);
    const oldest = pending.reduce<string | null>((min, scan) => (min === null || scan.recordedAt < min ? scan.recordedAt : min), null);
    return { cacheAvailable: true, pending: pending.length, pendingStudentIds: pending.map((scan) => scan.studentId), oldestPendingAt: oldest, lastFlushAt: flush.lastSuccessAt, lastFlushError: flush.lastError };
  } catch {
    return { cacheAvailable: false, pending: null, pendingStudentIds: [], oldestPendingAt: null, lastFlushAt: null, lastFlushError: null };
  }
}
