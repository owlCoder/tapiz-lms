import { buildChartData, computeStats } from "../../../utils/attendance";
import type { Subject } from "../../../shared/models/Subject";
import type { MyAttendance } from "../../../shared/models/Attendance";
import type { SessionType } from "../../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";
import type { PerTypeData } from "./types";

export function buildStudentAttendanceByType(
  attendances: MyAttendance[],
  sessions: Array<{ id: number; sessionType: string; sessionNumber: number }>,
  selectedSubject: Subject | null,
  primaryColor: string,
  translate: (key: string) => string,
): PerTypeData[] {
  const available = new Set(sessions.map((session) => session.sessionType as SessionType));
  // A term may have several realizations (different assistants/groups/days).
  // Attending any realization satisfies that term; the others are not absences.
  const termsByType = new Map<string, Set<number>>();
  for (const session of sessions) {
    const terms = termsByType.get(session.sessionType) ?? new Set<number>();
    terms.add(session.sessionNumber);
    termsByType.set(session.sessionType, terms);
  }
  return ALL_SESSION_TYPES.filter((type) => available.has(type)).map((type) => {
    const terms = termsByType.get(type)!;
    const typed = [...new Map(attendances
      .filter((attendance) => attendance.session.sessionType === type && terms.has(attendance.session.sessionNumber))
      .map((attendance) => [attendance.session.sessionNumber, attendance])).values()];
    const totalSessions = terms.size;
    const stats = computeStats(typed, totalSessions, selectedSubject, type, terms);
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
