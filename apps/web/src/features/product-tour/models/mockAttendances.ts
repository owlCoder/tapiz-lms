import type { Attendance } from "../../../shared/models/Attendance";
import type { Session } from "../../../shared/models/Session";
import type { Student } from "../../../shared/models/Student";

const DAY = 24 * 60 * 60 * 1000;
const NAMES = [["Ana", "Petrović"], ["Marko", "Ilić"], ["Jelena", "Jović"], ["Stefan", "Kostić"], ["Milica", "Lazić"], ["Nikola", "Pavlović"]];
const TERMS: Session["sessionType"][] = ["Predavanja", "Računarske vežbe", "Predavanja", "Računarske vežbe", "Predavanja", "Auditorne vežbe", "Predavanja", "Računarske vežbe"];

/** A small class with a few terms, for the attendance table of the product tour. */
export function buildMockAttendance() {
  const now = Date.now();
  const students = NAMES.map(([firstName, lastName], index) => ({ id: index + 1, firstName, lastName, indexNumber: 11 + index, smer: "SI", enrollmentYear: 2026 }) as Student);
  const sessions = TERMS.map((sessionType, index) => ({
    id: index + 1,
    sessionType,
    sessionNumber: TERMS.slice(0, index + 1).filter((type) => type === sessionType).length,
    createdAt: new Date(now - (TERMS.length - index) * 7 * DAY).toISOString(),
  }) as Session);
  const attendances = students.flatMap((student) => sessions
    // A fixed pattern with a few gaps, so the table reads like a real one.
    .filter((session) => (student.id * 7 + session.id * 3) % 5 !== 0)
    .map((session) => ({ id: student.id * 100 + session.id, recordedAt: session.createdAt, student: { id: student.id }, session: { id: session.id } }) as Attendance));
  return { students, sessions, attendances };
}
