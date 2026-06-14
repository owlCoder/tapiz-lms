import type { StatsBody } from "../schemas/stats.schema";

export interface AttendanceSummary {
  avgPct:             number;
  passing:            number;
  totalStudents:      number;
  enrolledCount:      number;
  attendanceRequired: number;
}

export function computeAttendanceSummary(body: StatsBody): AttendanceSummary {
  const { stats, matrix, subject } = body;
  const perStudent         = stats.perStudent;
  const totalSessions      = stats.totalSessions;
  const enrolledCount      = matrix?.enrolledCount ?? stats.totalStudents ?? 0;
  const attendanceRequired = 100 - (subject.absenceThreshold ?? 0);

  const avgPct =
    totalSessions > 0 && perStudent.length > 0
      ? Math.round(
          (perStudent.reduce((acc, s) => acc + parseInt(s.count), 0) /
            perStudent.length /
            totalSessions) *
            100,
        )
      : 0;

  const passing = perStudent.filter(
    (s) =>
      Math.round((parseInt(s.count) / totalSessions) * 100) >= attendanceRequired,
  ).length;

  return {
    avgPct,
    passing,
    totalStudents: perStudent.length,
    enrolledCount,
    attendanceRequired,
  };
}
