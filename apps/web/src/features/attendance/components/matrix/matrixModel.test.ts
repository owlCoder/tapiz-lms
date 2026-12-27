import { describe, expect, it } from "vitest";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Session } from "../../../../shared/models/Session";
import type { Student } from "../../../../shared/models/Student";
import { buildMatrix, matchesFilter } from "./matrixModel";

const session = (id: number, sessionNumber: number, sessionType = "Predavanja") =>
  ({ id, sessionNumber, sessionType, createdAt: `2026-10-0${id}T10:00:00Z` }) as Session;
const student = (id: number, lastName: string) => ({ id, firstName: "A", lastName }) as Student;
const attendance = (id: number, studentId: number, sessionId: number) =>
  ({ id, student: { id: studentId }, session: { id: sessionId } }) as Attendance;

describe("attendance matrix", () => {
  it("puts two groups of one term in one column and counts the student once", () => {
    const matrix = buildMatrix(
      [session(1, 1), session(2, 1), session(3, 2)],
      [attendance(10, 7, 1), attendance(11, 7, 2)],
      [student(7, "Petrović"), student(8, "Ilić")],
    );
    expect(matrix.terms.map((term) => [term.number, term.sessions.length, term.present])).toEqual([[1, 2, 1], [2, 1, 0]]);
    expect(matrix.rows.map((row) => [row.student.id, row.attended])).toEqual([[8, 0], [7, 1]]);
  });

  it("keeps the saved record over a pending scan and shows a pending one on its own", () => {
    const matrix = buildMatrix(
      [session(1, 1)],
      [attendance(10, 7, 1)],
      [student(7, "A"), student(8, "B")],
      new Map([[1, [7, 8]]]),
    );
    expect(matrix.rows[0]!.marks.get("Predavanja#1")).toMatchObject({ id: 10 });
    expect(matrix.rows[1]!.marks.get("Predavanja#1")).toBe("pending");
    expect(matrix.terms[0]!.present).toBe(2);
  });

  it("filters students without presence and those at a quarter or less", () => {
    const row = (attended: number) => ({ student: student(1, "A"), marks: new Map(), attended });
    expect(matchesFilter(row(0), "none", 8)).toBe(true);
    expect(matchesFilter(row(1), "none", 8)).toBe(false);
    expect(matchesFilter(row(2), "low", 8)).toBe(true);
    expect(matchesFilter(row(3), "low", 8)).toBe(false);
  });
});
