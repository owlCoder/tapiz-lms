import assert from "node:assert/strict";
import { test } from "node:test";

process.env.JWT_SECRET = "student-attendance-test-only";

async function overview(sessions: Array<{ sessionType: string; sessionNumber: number }>) {
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const calls: Array<[number, number]> = [];
  const service = new AttendanceBaseService({
    findByStudentAndSubject: async (studentId: number, subjectId: number) => {
      calls.push([studentId, subjectId]);
      return { ok: true, value: [] };
    },
  } as never, {} as never, {
    findStudentViewBySubject: async (subjectId: number) => {
      assert.equal(subjectId, 7);
      return { ok: true, value: sessions };
    },
  } as never, {} as never, {} as never, {} as never, {} as never);
  return { result: await service.getMyAttendance(9, 7), calls };
}

test("student attendance total counts teaching terms, keeping types separate and parallel groups together", async () => {
  const { result, calls } = await overview([
    { sessionType: "Predavanja", sessionNumber: 1 },
    { sessionType: "Predavanja", sessionNumber: 1 },
    { sessionType: "Predavanja", sessionNumber: 2 },
    { sessionType: "Računarske vežbe", sessionNumber: 1 },
  ]);
  assert.deepEqual(calls, [[9, 7]]);
  assert(result.ok);
  assert.equal(result.value.totalSessions, 3);
});

test("student attendance total is zero before teaching begins", async () => {
  const { result } = await overview([]);
  assert(result.ok);
  assert.equal(result.value.totalSessions, 0);
});
