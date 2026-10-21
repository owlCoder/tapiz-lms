import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, students } from "../src/Infrastructure/db/schema";

test("student and assistant profile updates persist on MySQL", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { StudentBaseRepository } = await import("../src/Infrastructure/repositories/student/StudentBaseRepository");
  const { AssistantRepository } = await import("../src/Infrastructure/repositories/assistant/AssistantRepository");
  const studentRepo = new StudentBaseRepository(db);
  const assistantRepo = new AssistantRepository(db);
  const label = randomUUID().slice(0, 8);
  let studentId: number | undefined;
  let assistantId: number | undefined;
  try {
    const student = await studentRepo.save({
      email: `upd-${label}@example.invalid`, passwordHash: "synthetic", firstName: "Stari", lastName: "S",
      indexNumber: -800, enrollmentYear: 1900, smer: "SIIT",
    });
    assert.ok(student.ok);
    studentId = student.value.id;
    const updatedStudent = await studentRepo.update({ ...student.value, firstName: "Novi" });
    assert.ok(updatedStudent.ok, "updating a loaded student must not be refused");
    assert.equal(updatedStudent.value.firstName, "Novi");
    assert.equal(updatedStudent.value.id, studentId);

    const assistant = await assistantRepo.save({ email: `upd-a-${label}@example.invalid`, passwordHash: "x", firstName: "Stari", lastName: "A" });
    assert.ok(assistant.ok);
    assistantId = assistant.value.id;
    const updatedAssistant = await assistantRepo.update({ ...assistant.value, lastName: "Novi" });
    assert.ok(updatedAssistant.ok, "updating a loaded assistant must not be refused");
    assert.equal(updatedAssistant.value.lastName, "Novi");
  } finally {
    if (studentId) await db.delete(students).where(eq(students.id, studentId));
    if (assistantId) await db.delete(assistants).where(eq(assistants.id, assistantId));
    await closeDb();
  }
});
