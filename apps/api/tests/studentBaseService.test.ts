import test from "node:test";
import assert from "node:assert/strict";

import { StudentBaseService } from "../src/Application/services/student/StudentBaseService";
import type { Student } from "../src/Domain/models/Student";
import type { IStudentBaseRepository } from "../src/Domain/repositories/student/IStudentBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../src/Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { ErrCode, Ok, type Result } from "../src/shared/result";
import { MessageCode } from "../src/shared/errorCode";

function fixture(studentFacultyId: number | null, access: Result<boolean> = Ok(false)) {
  const student = {
    id: 42, facultyId: studentFacultyId, firstName: "Marko", lastName: "Petrović",
    email: "marko@example.invalid", smer: "IT", indexNumber: 123,
    enrollmentYear: 2024, isActive: true, grupa: 1,
  } as Student;
  const updates: Student[] = [];
  const accessChecks: Array<[number, number]> = [];
  const studentRepo = {
    findByIdFull: async () => Ok({ ...student }),
    update: async (value: Student) => {
      updates.push(value);
      return Ok(value);
    },
  } as unknown as IStudentBaseRepository;
  const subjectAssistantRepo = {
    isAssistantOfStudent: async (assistantId: number, studentId: number) => {
      accessChecks.push([assistantId, studentId]);
      return access;
    },
  } as unknown as ISubjectAssistantBaseRepository;

  return {
    service: new StudentBaseService(studentRepo, subjectAssistantRepo),
    updates, accessChecks,
  };
}

test("assistant may edit a student in their own faculty without subject enrollment", async () => {
  const { service, updates, accessChecks } = fixture(3);
  const result = await service.updateStudent(42, { firstName: "Petar", facultyId: 999 }, 3, 7);
  assert.equal(result.ok, true);
  assert.equal(updates.length, 1);
  assert.equal(updates[0]?.firstName, "Petar");
  assert.equal(updates[0]?.facultyId, 3, "request cannot change tenant identity");
  assert.deepEqual(accessChecks, []);
});

test("cross-faculty co-assistant may edit a student enrolled in their subject", async () => {
  const { service, updates, accessChecks } = fixture(3, Ok(true));
  const result = await service.updateStudent(42, { lastName: "Nikolić" }, 5, 7);
  assert.equal(result.ok, true);
  assert.deepEqual(accessChecks, [[7, 42]]);
  assert.equal(updates.length, 1);
  assert.equal(updates[0]?.lastName, "Nikolić");
});

test("unrelated assistant cannot edit a student from another faculty", async () => {
  const { service, updates, accessChecks } = fixture(3, Ok(false));
  const result = await service.updateStudent(42, { email: "new@example.invalid" }, 5, 7);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, MessageCode.STUDENT_NOT_IN_FACULTY);
  assert.deepEqual(accessChecks, [[7, 42]]);
  assert.deepEqual(updates, []);
});

test("subject-access lookup errors fail closed without updating", async () => {
  const { service, updates } = fixture(3, ErrCode(MessageCode.ACCESS_CHECK_FAILED));
  const result = await service.updateStudent(42, { firstName: "Petar" }, 5, 7);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, MessageCode.ACCESS_CHECK_FAILED);
  assert.deepEqual(updates, []);
});
