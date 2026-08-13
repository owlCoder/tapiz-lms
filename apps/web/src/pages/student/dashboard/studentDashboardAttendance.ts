import { buildChartData, computeStats } from "../../../utils/attendance";
import type { Subject } from "../../../shared/models/Subject";
import type { MyAttendance } from "../../../shared/models/Attendance";
import type { SessionType } from "../../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";
import type { PerTypeData } from "./types";

export function buildStudentAttendanceByType(
  attendances: MyAttendance[],
  sessions: Array<{ sessionType: string }>,
  selectedSubject: Subject | null,
  primaryColor: string,
  translate: (key: string) => string,
): PerTypeData[] {
  const available = new Set(sessions.map((session) => session.sessionType as SessionType));
  const totals: Record<string, number> = {};
  for (const session of sessions) totals[session.sessionType] = (totals[session.sessionType] ?? 0) + 1;
  return ALL_SESSION_TYPES.filter((type) => available.has(type)).map((type) => {
    const typed = attendances.filter((attendance) => attendance.session.sessionType === type);
    const totalSessions = totals[type] ?? 0;
    const stats = computeStats(typed, totalSessions, selectedSubject, type);
    return {
      type,
      attendances: typed,
      totalSessions,
      ...stats,
      doughnutData: buildChartData(typed, totalSessions, primaryColor, [translate("student.kpi.present"), translate("student.kpi.absent")]).doughnut,
    };
  });
}

export function overallAttendancePercent(data: PerTypeData[]): number | null {
  const attended = data.reduce((sum, item) => sum + item.attended, 0);
  const total = data.reduce((sum, item) => sum + item.totalSessions, 0);
  return total === 0 ? null : Math.round((attended / total) * 100);
}
