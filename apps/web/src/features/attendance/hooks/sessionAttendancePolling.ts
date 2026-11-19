import type { Session } from "../../../shared/models/Session";

type StudentRecord = { student: { id: number } };
export const ATTENDANCE_POLL_MS = 10_000;

/** Closed terms are static once every accepted scan has reached the database. */
export function sessionAttendanceInterval(
  session: Pick<Session, "isActive" | "qrExpiresAt">,
  committed: readonly StudentRecord[] | undefined,
  roster: readonly StudentRecord[] | undefined,
): number | false {
  if (session.isActive && Date.parse(session.qrExpiresAt) > Date.now()) return ATTENDANCE_POLL_MS;
  const saved = new Set(committed?.map(row => row.student.id));
  return roster?.some(row => !saved.has(row.student.id)) ? ATTENDANCE_POLL_MS : false;
}
