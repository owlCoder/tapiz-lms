import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

async function service(used: boolean, deleted: string[]) {
  const { InstitutionService } = await import("../src/Application/services/institution/InstitutionService");
  const repo = (name: string) => ({
    hasDependents: async () => ({ ok: true as const, value: used }),
    findById: async () => ({ ok: true as const, value: { id: 1, logoUrl: null } }),
    delete: async () => { deleted.push(name); return { ok: true as const, value: undefined }; },
  });
  const Ctor = InstitutionService as unknown as new (...deps: unknown[]) => InstanceType<typeof InstitutionService>;
  return new Ctor(repo("university"), repo("faculty"), {}, {}, {});
}

test("a university or faculty that still holds records is not deleted", async () => {
  const deleted: string[] = [];
  const institutions = await service(true, deleted);
  const university = await institutions.deleteUniversity(1);
  const faculty = await institutions.deleteFaculty(1);
  assert.equal(university.ok === false && university.error.code, "UNIVERSITY_HAS_DATA");
  assert.equal(faculty.ok === false && faculty.error.code, "FACULTY_HAS_DATA");
  assert.deepEqual(deleted, []);
});
