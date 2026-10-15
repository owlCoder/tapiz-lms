import type { StudentSessionView } from "../../Domain/dto/session/StudentSessionView";
import { cacheKey } from "../../shared/cacheKey";
import { invalidate } from "./cacheHelper";
import { cacheWithFallback } from "./cacheWithFallback";

/**
 * Per-subject student session list. Every enrolled student's dashboard reads the same list (and
 * its length, as the attendance denominator), so one cached copy replaces one query per student.
 * SessionBaseRepository invalidates it on every write to `sessions`; the TTL only bounds staleness
 * from writes that bypass the repository (cascading subject deletes).
 */
const SUBJECT_SESSIONS_TTL_S = 300;

const subjectSessionsKey = (subjectId: number) => cacheKey("sessions", "subject", subjectId, "student-view");

export function getSubjectSessionsCached(subjectId: number, load: () => Promise<StudentSessionView[]>): Promise<StudentSessionView[]> {
  return cacheWithFallback({ key: subjectSessionsKey(subjectId), ttlSeconds: SUBJECT_SESSIONS_TTL_S, fetch: load });
}

export function invalidateSubjectSessions(subjectId: number): Promise<void> {
  return invalidate(subjectSessionsKey(subjectId));
}
