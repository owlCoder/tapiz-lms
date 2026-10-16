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

/** In-flight loads per subject on this instance: a cold key under a burst costs one query, not one per request. */
const inFlight = new Map<number, Promise<StudentSessionView[]>>();

export function getSubjectSessionsCached(subjectId: number, load: () => Promise<StudentSessionView[]>): Promise<StudentSessionView[]> {
  const pending = inFlight.get(subjectId);
  if (pending) return pending;
  const request = cacheWithFallback({ key: subjectSessionsKey(subjectId), ttlSeconds: SUBJECT_SESSIONS_TTL_S, fetch: load })
    .finally(() => inFlight.delete(subjectId));
  inFlight.set(subjectId, request);
  return request;
}

export function invalidateSubjectSessions(subjectId: number): Promise<void> {
  // A load that started before this write may return the old list; later callers must not join it.
  inFlight.delete(subjectId);
  return invalidate(subjectSessionsKey(subjectId));
}
