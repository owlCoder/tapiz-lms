import { test } from "node:test";
import assert from "node:assert/strict";

import { Subject } from "../src/Domain/models/Subject";
import { Student } from "../src/Domain/models/Student";
import { Ok } from "../src/shared/result";
import type { Result } from "../src/shared/result";

// The service's module graph reaches config that requires this at load time, and `import` is
// hoisted above any assignment, so the service is loaded lazily once the env is set.
process.env.JWT_SECRET ??= "test-secret";

async function loadService() {
  return (await import("../src/Application/services/subject/SubjectEnrollmentService")).SubjectEnrollmentService;
}

/**
 * Enrolment is where a 7-character code becomes membership of a subject, with a place on its
 * roster and scoresheet. These cover the institution boundary around that: a code that reaches
 * someone outside the subject's faculty must not work, and must not reveal that it is real.
 */

const SUBJECT_ID = 10;
const SUBJECT_FACULTY = 1;
const OTHER_FACULTY = 2;

async function buildService(options: {
  subjectFacultyId: number | null;
  studentFacultyId: number | null;
  isActive?: boolean;
  onEnroll?: () => void;
}) {
  const SubjectEnrollmentService = await loadService();
  const subject = Object.assign(new Subject(), {
    id: SUBJECT_ID,
    isActive: options.isActive ?? true,
    allowSelfEnrollment: true,
  });

  const student = Object.assign(new Student(), {
    id: 5,
    facultyId: options.studentFacultyId,
  });

  const subjectBaseRepo = {
    findById: async (): Promise<Result<Subject | null>> => Ok(subject),
    findByEnrollCode: async (): Promise<Result<Subject | null>> => Ok(subject),
    findFacultyIdById: async (): Promise<Result<number | null>> => Ok(options.subjectFacultyId),
  };

  const subjectEnrollmentRepo = {
    enrollStudent: async (): Promise<Result<void>> => {
      options.onEnroll?.();
      return Ok(undefined);
    },
    enrollStudentsBulk: async (studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>> => {
      options.onEnroll?.();
      return Ok({ enrolled: studentIds, duplicates: [] });
    },
  };

  const subjectAssistantRepo = {
    hasAccess: async (): Promise<Result<boolean>> => Ok(true),
  };

  const studentRepo = {
    findById: async (): Promise<Result<Student>> => Ok(student),
    findFacultyIdsByIds: async (ids: number[]): Promise<Result<Map<number, number | null>>> =>
      Ok(new Map(ids.map((id) => [id, options.studentFacultyId]))),
  };

  return new SubjectEnrollmentService(
    subjectBaseRepo as never,
    subjectEnrollmentRepo as never,
    subjectAssistantRepo as never,
    studentRepo as never,
  );
}

test("enrollByCode: a student of the subject's own faculty is enrolled", async () => {
  let enrolled = false;
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: SUBJECT_FACULTY,
    onEnroll: () => { enrolled = true; },
  });

  const result = await service.enrollByCode(5, "ABC2345");

  assert.equal(result.ok, true);
  assert.ok(enrolled, "a matching faculty must actually enrol the student");
});

test("enrollByCode: another faculty's code does not enrol", async () => {
  let enrolled = false;
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: OTHER_FACULTY,
    onEnroll: () => { enrolled = true; },
  });

  const result = await service.enrollByCode(5, "ABC2345");

  assert.equal(result.ok, false);
  assert.ok(!enrolled, "a cross-faculty code must never reach the repository");
});

/**
 * The refusal must be indistinguishable from nonsense. A code is 7 characters, so any response
 * that confirms one exists is a guessing oracle — including the "inactive" case, which is why
 * the faculty check runs before `isActive`.
 */
test("enrollByCode: an inactive code from another faculty is refused identically to an unknown one", async () => {
  const activeService = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: OTHER_FACULTY,
    isActive: true,
  });
  const active = await activeService.enrollByCode(5, "ABC2345");

  const inactiveService = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: OTHER_FACULTY,
    isActive: false,
  });
  const inactive = await inactiveService.enrollByCode(5, "ABC2345");

  assert.equal(active.ok, false);
  assert.equal(inactive.ok, false);
  if (!active.ok && !inactive.ok) {
    assert.equal(inactive.statusCode, active.statusCode, "status must not distinguish the two");
    assert.deepEqual(inactive.error, active.error, "message must not distinguish the two");
  }
});

/** The subject's own faculty may still learn why its own inactive subject refused. */
test("enrollByCode: an inactive subject of the student's own faculty reports that plainly", async () => {
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: SUBJECT_FACULTY,
    isActive: false,
  });
  const result = await service.enrollByCode(5, "ABC2345");

  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.statusCode, 400, "an own-faculty inactive subject is a 400");
});

/** An unestablished pairing is not a match: refuse rather than assume. */
test("enrollByCode: a null faculty on either side refuses enrolment", async () => {
  for (const [subjectFacultyId, studentFacultyId] of [
    [null, SUBJECT_FACULTY],
    [SUBJECT_FACULTY, null],
    [null, null],
  ] as const) {
    let enrolled = false;
    const service = await buildService({
      subjectFacultyId,
      studentFacultyId,
      onEnroll: () => { enrolled = true; },
    });

    const result = await service.enrollByCode(5, "ABC2345");

    assert.equal(result.ok, false, `null pairing (${subjectFacultyId}, ${studentFacultyId}) must refuse`);
    assert.ok(!enrolled);
  }
});

// ── Assistant-driven enrolment ────────────────────────────────────────────────

test("enrollStudent: an assistant cannot add a student from another faculty", async () => {
  let enrolled = false;
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: OTHER_FACULTY,
    onEnroll: () => { enrolled = true; },
  });

  const result = await service.enrollStudent(7, SUBJECT_ID, 5);

  assert.equal(result.ok, false);
  assert.ok(!enrolled, "teaching a subject is not permission to reach across institutions");
});

test("enrollStudent: an assistant can add a student from the subject's faculty", async () => {
  let enrolled = false;
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: SUBJECT_FACULTY,
    onEnroll: () => { enrolled = true; },
  });

  const result = await service.enrollStudent(7, SUBJECT_ID, 5);

  assert.equal(result.ok, true);
  assert.ok(enrolled);
});

/** One outsider in a batch fails the whole batch rather than being silently included. */
test("enrollStudentsBulk: a batch containing an outsider is refused", async () => {
  let enrolled = false;
  const service = await buildService({
    subjectFacultyId: SUBJECT_FACULTY,
    studentFacultyId: OTHER_FACULTY,
    onEnroll: () => { enrolled = true; },
  });

  const result = await service.enrollStudentsBulk(7, SUBJECT_ID, [5, 6, 7]);

  assert.equal(result.ok, false);
  assert.ok(!enrolled);
});
