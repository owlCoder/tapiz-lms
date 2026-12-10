import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { students } from "../src/Infrastructure/db/schema";

test("student search covers first name, surname, email, full name and index", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { StudentBaseRepository } = await import("../src/Infrastructure/repositories/student/StudentBaseRepository");
  const repo = new StudentBaseRepository(db);
  // Ends in a letter: a term ending in a digit is searched as an index number, not as a name.
  const suffix = `${randomUUID().replace(/-/g, "").slice(0, 10)}x`;
  const firstName = `Marko${suffix}`;
  const lastName = `Petrović${suffix}`;
  const email = `student-search-${suffix}@example.invalid`;
  const indexNumber = 500_000 + parseInt(suffix.slice(0, 4), 16);
  let studentId: number | undefined;
  try {
    const created = await repo.save({
      firstName, lastName, email, passwordHash: "synthetic",
      smer: `T${suffix.slice(0, 4).toUpperCase()}`,
      indexNumber, enrollmentYear: 2024, isApproved: true,
    });
    assert.ok(created.ok);
    studentId = created.value.id;

    const matches = async (search: string) => {
      const found = await repo.findAllPaged(
        { page: 1, limit: 100 }, search, undefined, undefined,
        undefined, "asc", undefined, undefined, false,
      );
      assert.ok(found.ok, `student search failed for ${search}`);
      return found.value.data.some((student) => student.id === studentId);
    };

    for (const query of [
      firstName,
      lastName,
      lastName.toUpperCase(),
      email,
      `${firstName} ${lastName}`,
      `${lastName} ${firstName}`,
      String(indexNumber),
    ]) {
      assert.equal(await matches(query), true, `search should match: ${query}`);
    }
    assert.equal(await matches(`no-such-student-${suffix}`), false);
  } finally {
    if (studentId !== undefined) await db.delete(students).where(eq(students.id, studentId));
    await closeDb();
  }
});
