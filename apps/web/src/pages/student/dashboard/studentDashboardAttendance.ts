import { attendanceByType } from "../../../utils/attendance";
import type { Subject } from "../../../shared/models/Subject";
import type { MyAttendance } from "../../../shared/models/Attendance";
import type { PerTypeData } from "./types";

export function buildStudentAttendanceByType(
  attendances: MyAttendance[],
  sessions: Array<{ id: number; sessionType: string; sessionNumber: number }>,
  selectedSubject: Subject | null,
): PerTypeData[] {
  return attendanceByType(attendances, sessions, selectedSubject);
}

export function overallAttendancePercent(data: PerTypeData[]): number | null {
  const attended = data.reduce((sum, item) => sum + item.attended, 0);
  const total = data.reduce((sum, item) => sum + item.totalSessions, 0);
  return total === 0 ? null : Math.round((attended / total) * 100);
}
