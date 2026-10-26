import { describe, expect, it } from "vitest";
import type { MyAttendance } from "../../../shared/models/Attendance";
import type { Subject } from "../../../shared/models/Subject";
import { buildStudentAttendanceByType, overallAttendancePercent } from "./studentDashboardAttendance";
import { computeExamEligibility } from "../../../utils/attendance";

const lecture = "Predavanja";
const exercise = "Računarske vežbe";
const session = (id: number, sessionNumber: number, sessionType = lecture) => ({ id, sessionNumber, sessionType });
const attended = (id: number, sessionNumber: number, sessionType = lecture): MyAttendance => ({
  id, recordedAt: "2026-10-26T10:00:00Z", session: session(id, sessionNumber, sessionType),
});
const subject = { absenceThreshold: 5, sessionTypeLimits: {}, minAttendancePct: null } as Subject;
const build = (records: MyAttendance[], sessions: ReturnType<typeof session>[], policy = subject) =>
  buildStudentAttendanceByType(records, sessions, policy, "#111", key => key);

describe("student attendance by teaching term", () => {
  it("counts parallel groups and repeat realizations once, including when the student attended both", () => {
    const result = build([attended(1, 1), attended(2, 1)], [session(1, 1), session(2, 1), session(3, 2)]);
    expect(result[0]).toMatchObject({ totalSessions: 2, attended: 1, missing: 1, pct: 50, streak: 0 });
    expect(result[0].doughnutData.datasets[0].data).toEqual([1, 1]);
    expect(result[0].attendances).toHaveLength(1);
    expect(overallAttendancePercent(result)).toBe(50);
  });

  it("keeps equal term numbers in different teaching types separate and weights by their totals", () => {
    const result = build([attended(1, 1), attended(3, 1, exercise)],
      [session(1, 1), session(2, 1), session(3, 1, exercise), session(4, 2, exercise), session(5, 3, exercise)]);
    expect(result.map(row => [row.totalSessions, row.attended])).toEqual([[1, 1], [3, 1]]);
    expect(overallAttendancePercent(result)).toBe(50);
  });

  it("honors zero allowed absences and updates when the selected subject's policy changes", () => {
    const sessions = [session(1, 1), session(2, 2)];
    const strict = { ...subject, sessionTypeLimits: { [lecture]: 0 } };
    expect(build([attended(1, 1)], sessions, strict)[0]).toMatchObject({ absenceThreshold: 0, meetsRequirement: false });
    expect(build([attended(1, 1)], sessions, subject)[0].meetsRequirement).toBe(true);
  });

  it("does not count stale attendance for terms absent from the current session list", () => {
    const result = build([attended(1, 1), attended(99, 9)], [session(1, 1)]);
    expect(result[0]).toMatchObject({ attended: 1, totalSessions: 1, missing: 0, pct: 100 });
  });

  it("builds a current streak from held terms rather than assuming contiguous class numbers", () => {
    const result = build([attended(2, 2), attended(4, 4)], [session(2, 2), session(4, 4)]);
    expect(result[0].streak).toBe(2);
  });

  it("has no percentage before sessions exist", () => {
    expect(overallAttendancePercent(build([], []))).toBeNull();
  });

  it("does not lose an allowed absence through floating-point rounding at the exam threshold", () => {
    expect(computeExamEligibility(1, 5, 80)).toMatchObject({ maxAbsencesAllowed: 1, isEligible: true });
    expect(computeExamEligibility(2, 5, 80)?.isEligible).toBe(false);
  });
});
