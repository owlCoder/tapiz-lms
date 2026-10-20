import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, sessions, subjects } from "../src/Infrastructure/db/schema";
import { insertAndReturn } from "../src/Infrastructure/repositories/shared/mysqlWrites";
import { isDuplicateKeyError } from "../src/shared/databaseErrors";

test("a numbered class is one session per day it is held", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { SessionBaseRepository } = await import("../src/Infrastructure/repositories/session/SessionBaseRepository");
  const repo = new SessionBaseRepository(db);
  const label = randomUUID().slice(0, 8);
  let assistantId: number | undefined;
  let subjectId: number | undefined;
  try {
    assistantId = (await insertAndReturn(db, assistants, { email: `occ-${label}@example.invalid`, passwordHash: "x", firstName: "O" })).id;
    subjectId = (await insertAndReturn(db, subjects, { assistant_id: assistantId, name: "Occurrence", code: `OCC-${label}`, academicYear: "2026/2027" })).id;
    const base = { sessionNumber: 3, sessionType: "Računarske vežbe" as const, qrExpiresAt: new Date(), isActive: true, subject_id: subjectId, assistant_id: assistantId };
    const monday = await insertAndReturn(db, sessions, { ...base, qrToken: `${label}-mon`, heldOn: "2026-10-19" });
    const thursday = await insertAndReturn(db, sessions, { ...base, qrToken: `${label}-thu`, heldOn: "2026-10-22" });
    assert.notEqual(monday.id, thursday.id);
    await assert.rejects(insertAndReturn(db, sessions, { ...base, qrToken: `${label}-mon-2`, heldOn: "2026-10-19" }), isDuplicateKeyError);

    const found = await repo.findOccurrence(3, subjectId, assistantId, "Računarske vežbe", "2026-10-22");
    assert.equal(found.ok && found.value?.id, thursday.id);
    const none = await repo.findOccurrence(3, subjectId, assistantId, "Računarske vežbe", "2026-10-23");
    assert.equal(none.ok && none.value, null);
  } finally {
    if (subjectId) await db.delete(sessions).where(inArray(sessions.subject_id, [subjectId]));
    if (subjectId) await db.delete(subjects).where(inArray(subjects.id, [subjectId]));
    if (assistantId) await db.delete(assistants).where(inArray(assistants.id, [assistantId]));
    await closeDb();
  }
});
