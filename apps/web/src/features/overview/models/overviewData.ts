import type { SubjectReport } from "../../../shared/models/SubjectReport";

export interface SubjectRowData {
  id: number;
  name: string;
  attendancePct: number | null;
  /** Names of the students under the attendance condition. */
  atRisk: string[];
}

export interface LatestSession {
  subjectName: string;
  subjectCode: string;
  sessionNumber: number;
  heldAt: Date;
  enrolled: number;
  held: number;
}

export function subjectRows(subjects: { id: number; name: string }[], reports: SubjectReport[]): SubjectRowData[] {
  return subjects.map((subject) => {
    const report = reports.find((entry) => entry.subjectId === subject.id);
    return {
      id: subject.id,
      name: subject.name,
      attendancePct: report && report.totalSessions > 0 ? Math.round(report.avgAttendancePct) : null,
      atRisk: (report?.studentsAtRisk ?? []).map((student) => `${student.firstName} ${student.lastName}`),
    };
  });
}

/** The session held last, in any subject: the one a teacher most likely continues from. */
export function latestSession(reports: SubjectReport[]): LatestSession | null {
  const all = reports.flatMap((report) => report.sessionAttendance.map((session) => ({ report, session })));
  if (all.length === 0) return null;
  const { report, session } = all.reduce((a, b) =>
    (Date.parse(b.session.createdAt) - Date.parse(a.session.createdAt) || b.session.sessionNumber - a.session.sessionNumber) > 0 ? b : a);
  return {
    subjectName: report.subjectName,
    subjectCode: report.subjectCode,
    sessionNumber: session.sessionNumber,
    heldAt: new Date(session.createdAt),
    enrolled: report.enrolledCount,
    held: report.totalSessions,
  };
}

/** How many different students are under the attendance condition somewhere. */
export function atRiskCount(reports: SubjectReport[]) {
  return new Set(reports.flatMap((report) => report.studentsAtRisk.map((student) => student.studentId))).size;
}
