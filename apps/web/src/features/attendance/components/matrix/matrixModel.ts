import type { Attendance } from "../../../../shared/models/Attendance";
import type { Session, SessionType } from "../../../../shared/models/Session";
import type { Student } from "../../../../shared/models/Student";

/**
 * One column: a term (type and number). Several assistants or days may hold the same term, and
 * attending any of them is attending it.
 */
export interface Term {
  key: string;
  number: number;
  type: SessionType;
  /** When it was first held. */
  date: string;
  sessions: Session[];
  present: number;
}

/** A saved record, or "pending" for a scan that is accepted and not saved yet. */
export type Mark = Attendance | "pending";

export interface MatrixRow {
  student: Student;
  marks: Map<string, Mark>;
  attended: number;
}

export interface Matrix {
  terms: Term[];
  rows: MatrixRow[];
}

const keyOf = (session: { sessionType: string; sessionNumber: number }) => `${session.sessionType}#${session.sessionNumber}`;

export function buildMatrix(
  sessions: Session[],
  attendances: Attendance[],
  students: Student[],
  /** Students the live roster of a session knows about, by session id. */
  pending: Map<number, number[]> = new Map(),
): Matrix {
  const terms = new Map<string, Term>();
  const termOfSession = new Map<number, string>();
  for (const session of [...sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)) {
    const key = keyOf(session);
    termOfSession.set(session.id, key);
    const term = terms.get(key);
    if (term) term.sessions.push(session);
    else terms.set(key, { key, number: session.sessionNumber, type: session.sessionType, date: session.createdAt, sessions: [session], present: 0 });
  }

  const marks = new Map<number, Map<string, Mark>>();
  const put = (studentId: number, sessionId: number, mark: Mark) => {
    const key = termOfSession.get(sessionId);
    if (!key) return;
    const own = marks.get(studentId) ?? new Map<string, Mark>();
    // A saved record wins over a pending one; it is the one that can be deleted.
    if (mark !== "pending" || !own.has(key)) own.set(key, mark);
    marks.set(studentId, own);
  };
  for (const attendance of attendances) put(attendance.student.id, attendance.session.id, attendance);
  for (const [sessionId, studentIds] of pending) for (const studentId of studentIds) put(studentId, sessionId, "pending");

  const rows = [...students]
    .sort((a, b) => a.lastName.localeCompare(b.lastName, "sr") || a.firstName.localeCompare(b.firstName, "sr"))
    .map((student) => {
      const own = marks.get(student.id) ?? new Map<string, Mark>();
      for (const key of own.keys()) terms.get(key)!.present += 1;
      return { student, marks: own, attended: own.size };
    });

  return { terms: [...terms.values()], rows };
}

export type MatrixFilter = "all" | "none" | "low";

/** "Low" is a quarter of the held terms or fewer. */
export function matchesFilter(row: MatrixRow, filter: MatrixFilter, terms: number) {
  if (filter === "none") return row.attended === 0;
  if (filter === "low") return row.attended <= Math.floor(terms * 0.25);
  return true;
}
