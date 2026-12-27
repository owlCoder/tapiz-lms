import type { AttendanceMatrix, AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { pct, resolveTotalStudents } from "../../../../utils/math";

export interface StudentShare {
  key: string;
  name: string;
  index: string;
  attended: number;
  percent: number;
  /** More absences than the subject allows. */
  over: boolean;
}

export interface Figures {
  enrolled: number;
  sessions: number;
  marks: number;
  average: number;
  inNorm: number;
  perSession: { number: number; percent: number }[];
  /** Lowest attendance first. */
  students: StudentShare[];
  /** Percent of students in each fifth of the attendance scale. */
  spread: number[];
}

export function summarize(stats: AttendanceStats, matrix: AttendanceMatrix | null, threshold: number): Figures {
  const total = stats.totalSessions;
  const enrolled = matrix?.enrolledCount ?? resolveTotalStudents(stats.totalStudents);
  const students = stats.perStudent
    .map((student) => {
      const attended = Number(student.count);
      return {
        key: `${student.smer}-${student.indexNumber}-${student.enrollmentYear}`,
        name: `${student.lastName} ${student.firstName}`,
        index: `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`,
        attended,
        percent: pct(attended, total),
        over: total - attended > threshold,
      };
    })
    .sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name, "sr"));

  const spread = [0, 0, 0, 0, 0];
  for (const student of students) spread[Math.min(4, Math.floor(student.percent / 20))]! += 1;
  const marks = students.reduce((sum, student) => sum + student.attended, 0);

  return {
    enrolled,
    sessions: total,
    marks,
    average: pct(marks, total * students.length),
    inNorm: students.filter((student) => !student.over).length,
    perSession: stats.perSession.map((session) => ({ number: Number(session.sessionNumber), percent: pct(Number(session.count), enrolled) })),
    students,
    spread: spread.map((count) => pct(count, students.length)),
  };
}
