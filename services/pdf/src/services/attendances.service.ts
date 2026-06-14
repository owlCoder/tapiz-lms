import type { AttendancesBody } from "../schemas/attendances.schema";

export interface AttendanceStats {
  sessionCounts:  Record<number, number>;
  sessionNums:    number[];
  uniqueStudents: number;
  avgPerSession:  number;
}

export function computeAttendanceStats(
  attendances: AttendancesBody["attendances"],
): AttendanceStats {
  const sessionCounts: Record<number, number> = {};
  attendances.forEach((a) => {
    const n = a.session?.sessionNumber;
    if (n) sessionCounts[n] = (sessionCounts[n] ?? 0) + 1;
  });

  const sessionNums    = Object.keys(sessionCounts).map(Number).sort((a, b) => a - b);
  const uniqueStudents = new Set(attendances.map((a) => a.student?.id)).size;
  const avgPerSession  = sessionNums.length
    ? Math.round(attendances.length / sessionNums.length)
    : 0;

  return { sessionCounts, sessionNums, uniqueStudents, avgPerSession };
}
