import { getValkeyClient } from "./valkeyClient";

const ENROLLMENT_TTL_S = 24 * 3600;

export const sessionScanKey = (sessionId: number) => `session:scan:${sessionId}`;
export const enrollmentSetKey = (subjectId: number) => `enrollment:${subjectId}`;

export interface SessionScanCache {
  token: string;
  expiresAt: string;
  expiresAtUnix: number; // unix seconds — used by Lua atomic scan script
  subjectId: number;
  sessionNumber: number;
}

export async function setSessionScanCache(sessionId: number, data: Omit<SessionScanCache, "expiresAtUnix">): Promise<void> {
  const expiresAtUnix = Math.floor(new Date(data.expiresAt).getTime() / 1000);
  const ttl = Math.max(1, expiresAtUnix - Math.floor(Date.now() / 1000));
  const full: SessionScanCache = { ...data, expiresAtUnix };
  await getValkeyClient().setex(sessionScanKey(sessionId), ttl, JSON.stringify(full));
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
    const isMember = await valkey.sismember(key, String(studentId));
    if (isMember === 1) return true;
    // Distinguish "not cached" (key missing) from "cached but not enrolled"
    const exists = await valkey.exists(key);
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
    const exists = await valkey.exists(key);
    if (!exists) return;
    const type = await valkey.type(key);
    if (type !== "set") {
      await valkey.del(key);
      await valkey.sadd(key, String(studentId));
      await valkey.expire(key, ENROLLMENT_TTL_S);
      return;
    }
    await valkey.sadd(key, String(studentId));
    await valkey.expire(key, ENROLLMENT_TTL_S);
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
