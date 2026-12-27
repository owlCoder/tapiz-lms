import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

const NOW = Date.parse("2026-12-27T12:00:00.000Z");
const ok = <T>(value: T) => async () => ({ ok: true as const, value });

async function service(render: (payload: unknown) => Promise<Uint8Array>, enabled = true) {
  const { TranscriptService } = await import("../src/Application/services/student/TranscriptService");
  return new TranscriptService({
    students: { getProfile: ok({ firstName: "Ana", lastName: "Anić", indexNumber: 4, enrollmentYear: 2025 }) as never },
    subjects: { getStudentSubjects: ok([{ id: 1, name: "Baze", code: "BP" }]) as never },
    sheets: { listSubjectsWithSheetsForStudent: ok([{ subject: { id: 1 }, sheets: [{}, {}] }]) as never },
    attendance: { getMyAllAttendance: ok([{ subjectId: 1, attendedAllTime: 7, totalSessionsAllTime: 9 }]) as never },
    exams: {
      listMyTerms: ok([
        { subjectId: 1, isRegistered: true, examAt: new Date("2026-12-01T09:00:00Z") },
        { subjectId: 1, isRegistered: true, examAt: new Date("2027-01-20T09:00:00Z") },
        { subjectId: 1, isRegistered: false, examAt: new Date("2026-11-01T09:00:00Z") },
        { subjectId: 2, isRegistered: true, examAt: new Date("2026-11-01T09:00:00Z") },
      ]) as never,
    },
    pdf: { isEnabled: () => enabled, render },
    now: () => NOW,
  });
}

test("the certificate is built from stored records, not from anything the caller sends", async () => {
  let sent: unknown;
  const transcript = await service(async (payload) => { sent = payload; return new Uint8Array([1]); });

  const result = await transcript.renderPdf(5);

  assert.equal(result.ok, true);
  assert.deepEqual(sent, {
    student: { name: "Ana Anić", indexNumber: "4/2025" },
    subjects: [{
      subjectName: "Baze", subjectCode: "BP", sheetCount: 2,
      attendedAllTime: 7, totalSessionsAllTime: 9,
      examsRegistered: 2, examsPassed: 1, examsUpcoming: 1,
    }],
  });
});

test("an unreachable or unconfigured PDF service is reported as unavailable", async () => {
  const failing = await service(async () => { throw new Error("down"); });
  const off = await service(async () => new Uint8Array(), false);

  for (const transcript of [failing, off]) {
    const result = await transcript.renderPdf(5);
    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.statusCode, 503);
  }
});
