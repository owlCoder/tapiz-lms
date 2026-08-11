import { test } from "node:test";
import assert from "node:assert/strict";
import { CourseHealthService } from "../src/Application/services/courseHealth/CourseHealthService";
import type { ICourseHealthRepository } from "../src/Domain/repositories/courseHealth/ICourseHealthRepository";
import type { ISubjectAssistantBaseRepository } from "../src/Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";

const tenant = { universityId: 1, facultyId: 2 };
const snapshot = {
  subject: { id: 3, name: "Programiranje", code: "PRG" },
  enrolledStudents: 12,
  publishedMaterials: 0,
  activities: [],
  quizzes: [],
};

test("CourseHealthService denies a non-member before reading aggregate course data", async () => {
  let repositoryCalled = false;
  const service = new CourseHealthService(
    { getSubjectSnapshot: async () => { repositoryCalled = true; return { ok: true, value: snapshot }; } } as ICourseHealthRepository,
    { hasAccess: async () => ({ ok: true, value: false }) } as ISubjectAssistantBaseRepository,
  );
  const result = await service.getSubjectHealth(3, 7, tenant);
  assert.equal(result.ok, false);
  assert.equal(repositoryCalled, false);
  if (!result.ok) assert.equal(result.error.code, "SUBJECT_ACCESS_DENIED");
});

test("CourseHealthService passes the authenticated tenant scope into the aggregate repository", async () => {
  let receivedTenant: unknown;
  const service = new CourseHealthService(
    { getSubjectSnapshot: async (_subjectId, scope) => { receivedTenant = scope; return { ok: true, value: snapshot }; } } as ICourseHealthRepository,
    { hasAccess: async () => ({ ok: true, value: true }) } as ISubjectAssistantBaseRepository,
  );
  const result = await service.getSubjectHealth(3, 7, tenant);
  assert.equal(result.ok, true);
  assert.deepEqual(receivedTenant, tenant);
});
