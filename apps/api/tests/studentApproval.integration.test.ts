import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { faculties, students, universities } from "../src/Infrastructure/db/schema";
import { insertAndReturn } from "../src/Infrastructure/repositories/shared/mysqlWrites";

test("student approval is faculty-scoped, all-or-nothing and race-safe on MySQL", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { StudentBaseRepository } = await import("../src/Infrastructure/repositories/student/StudentBaseRepository");
  const repo = new StudentBaseRepository(db);
  const label = randomUUID().slice(0, 8);
  const studentIds: number[] = [];
  let universityId: number | undefined;
  const facultyIds: number[] = [];
  try {
    universityId = (await insertAndReturn(db, universities, { name: `U ${label}`, shortName: `U${label}` })).id;
    for (const name of ["A", "B"]) {
      facultyIds.push((await insertAndReturn(db, faculties, { universityId, name: `${name} ${label}`, shortName: `${name}${label}` })).id);
    }
    const [own, other] = facultyIds;
    for (const [i, facultyId] of [own, own, own, other].entries()) {
      studentIds.push((await insertAndReturn(db, students, {
        email: `approval-${label}-${i}@example.invalid`, passwordHash: "synthetic", firstName: "S", lastName: "P",
        indexNumber: -900 - i, enrollmentYear: 1900, universityId, facultyId,
      })).id);
    }
    const [a, b, c, foreign] = studentIds;
    const approver = { id: 1, role: "faculty_manager" as const };

    const rejected = await repo.approvePending([a, foreign], own, approver);
    assert.deepEqual(rejected.ok && rejected.value, { approved: [], alreadyApproved: [], outOfScope: [foreign] });

    // Two identical requests racing: exactly one of them approves each student.
    const results = await Promise.all([repo.approvePending([a, b], own, approver), repo.approvePending([a, b], own, approver)]);
    const approvedTotal = results.flatMap((result) => (result.ok ? result.value.approved : []));
    assert.deepEqual(approvedTotal.sort(), [a, b].sort());

    const rows = await db.select().from(students).where(inArray(students.id, studentIds));
    const byId = new Map(rows.map((row) => [row.id, row]));
    assert.equal(byId.get(a)?.isApproved, true);
    assert.equal(byId.get(a)?.approvedById, 1);
    assert.equal(byId.get(a)?.approvedByRole, "faculty_manager");
    assert.ok(byId.get(a)?.approvedAt instanceof Date);
    assert.equal(byId.get(c)?.isApproved, false, "an unselected student of the same faculty stays pending");
    assert.equal(byId.get(foreign)?.isApproved, false);
  } finally {
    if (studentIds.length) await db.delete(students).where(inArray(students.id, studentIds));
    if (facultyIds.length) await db.delete(faculties).where(inArray(faculties.id, facultyIds));
    if (universityId) await db.delete(universities).where(inArray(universities.id, [universityId]));
    await closeDb();
  }
});
