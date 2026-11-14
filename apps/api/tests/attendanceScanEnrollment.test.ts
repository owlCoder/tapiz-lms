import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";
// Force the fallback even when the full suite has an isolated Valkey available.
process.env.VALKEY_URL = "redis://127.0.0.1:1";

/**
 * Characterization tests for the enrollment gate in `AttendanceScanService.scan`.
 *
 * There is no Valkey in the test environment, so `atomicScan` throws and the service falls through
 * to its DB path — which is exactly the path these tests need. The rule being pinned is the one
 * that must not soften: an unenrolled student is refused even when every cache layer is
 * unavailable. The scan path is the most load-bearing endpoint in the product (hundreds of
 * students scanning at once) and had no test coverage at all.
 */

const SESSION_ID = 1;
const SUBJECT_ID = 5;
const STUDENT_ID = 9;
const TOKEN = "valid-token";

function futureDate() {
  return new Date(Date.now() + 60 * 60 * 1000);
}

const session = {
  id: SESSION_ID,
  sessionNumber: 3,
  qrToken: TOKEN,
  qrExpiresAt: futureDate(),
  sessionType: "vezbe",
  subject: { id: SUBJECT_ID },
  assistant: { id: 77 },
};

type Calls = { enrollmentChecked: number; saved: number };

function buildService(opts: {
  enrolled?: boolean | "error";
  students?: Array<{ student: { id: number } }> | "error";
  existingAttendance?: boolean;
  existingTerm?: boolean;
} = {}) {
  const calls: Calls = { enrollmentChecked: 0, saved: 0 };

  const enrollmentChecker = {
    isStudentEnrolled: async () => {
      calls.enrollmentChecked += 1;
      if (opts.enrolled === "error") {
        return { ok: false, error: { code: "INTERNAL_ERROR", message: "boom" }, statusCode: 500 };
      }
      return { ok: true, value: opts.enrolled ?? true };
    },
  };

  const subjectEnrollmentRepo = {
    findSubjectStudents: async () =>
      opts.students === "error"
        ? { ok: false, error: { code: "INTERNAL_ERROR", message: "boom" }, statusCode: 500 }
        : { ok: true, value: opts.students ?? [] },
  };

  const attendanceBaseRepo = {
    findByStudentAndSession: async () => ({ ok: true, value: opts.existingAttendance ? { id: 1 } : null }),
    findByStudentAndTerm: async () => ({ ok: true, value: opts.existingTerm ?? false }),
    saveOrSkipDuplicate: async () => {
      calls.saved += 1;
      return { ok: true, value: { recordedAt: new Date() } };
    },
  };

  const sessionRepo = { findById: async () => ({ ok: true, value: session }) };
  const studentRepo = { findByIdFull: async () => ({ ok: true, value: { id: STUDENT_ID } }) };
  const logger = { warn: () => {}, error: () => {}, info: () => {} };
  const subjectAssistantRepo = { hasAccess: async () => ({ ok: true, value: true }) };

  return {
    calls,
    deps: [attendanceBaseRepo, enrollmentChecker, sessionRepo, studentRepo, logger,
           subjectAssistantRepo, subjectEnrollmentRepo],
  };
}

async function scan(opts: Parameters<typeof buildService>[0] = {}, token = TOKEN) {
  const { AttendanceScanService } = await import(
    "../src/Application/services/attendance/AttendanceScanService"
  );
  const { calls, deps } = buildService(opts);
  const service = new AttendanceScanService(...(deps as never as ConstructorParameters<typeof AttendanceScanService>));
  const result = await service.scan(STUDENT_ID, { sessionId: SESSION_ID, token });
  return { result, calls };
}

test("scan: an enrolled student is recorded", async () => {
  const { result, calls } = await scan({ enrolled: true });

  assert.equal(result.ok, true);
  assert.equal(calls.saved, 1);
});

test("scan: an unenrolled student is refused even with every cache unavailable", async () => {
  // The Lua script normally enforces this, but it cannot run without Valkey. The DB fallback
  // must refuse rather than fail open — an unenrolled scan recorded here is attendance the
  // student was never entitled to.
  const { result, calls } = await scan({ enrolled: false });

  assert.equal(result.ok, false);
  assert.equal(calls.saved, 0, "an unenrolled student must never reach the save");
});

test("scan: a failed enrollment lookup refuses rather than recording", async () => {
  // Enrollment unknown is not the same as enrolled: failing open here would hand out attendance
  // on a transient DB error.
  const { result, calls } = await scan({ enrolled: "error" });

  assert.equal(result.ok, false);
  assert.equal(calls.saved, 0);
});

test("scan: enrollment is still checked when warming the cache fails", async () => {
  // `ensureEnrollmentWarm` returns false when the student list cannot be read, which is what
  // makes the DB enrollment check mandatory on that branch.
  const { result, calls } = await scan({ students: "error", enrolled: false });

  assert.equal(result.ok, false);
  assert.ok(calls.enrollmentChecked >= 1, "the DB enrollment check must run when warming fails");
  assert.equal(calls.saved, 0);
});

test("scan: a wrong token is rejected before any enrollment work", async () => {
  const { result, calls } = await scan({ enrolled: true }, "wrong-token");

  assert.equal(result.ok, false);
  assert.equal(calls.saved, 0);
});

test("scan: a missing sessionId or token is rejected outright", async () => {
  const { AttendanceScanService } = await import(
    "../src/Application/services/attendance/AttendanceScanService"
  );
  const { deps } = buildService();
  const service = new AttendanceScanService(...(deps as never as ConstructorParameters<typeof AttendanceScanService>));

  assert.equal((await service.scan(STUDENT_ID, { sessionId: 0, token: TOKEN })).ok, false);
  assert.equal((await service.scan(STUDENT_ID, { sessionId: SESSION_ID, token: "" })).ok, false);
});

test("scan: a student already recorded for this session is not recorded twice", async () => {
  const { result, calls } = await scan({ enrolled: true, existingAttendance: true });

  assert.equal(result.ok, false);
  assert.equal(calls.saved, 0);
});

test("scan: another assistant is allowed for a new term, but not a duplicate of the same term", async () => {
  const accepted = await scan({ enrolled: true, existingTerm: false });
  assert.equal(accepted.result.ok, true);
  assert.equal(accepted.calls.saved, 1);
  const duplicate = await scan({ enrolled: true, existingTerm: true });
  assert.equal(duplicate.result.ok, false);
  if (!duplicate.result.ok) assert.equal(duplicate.result.error.code, "ATTENDANCE_ALREADY_RECORDED");
  assert.equal(duplicate.calls.saved, 0);
});
