import assert from "node:assert/strict";
import { test } from "node:test";
import { eq } from "drizzle-orm";

import type { Db } from "../src/Infrastructure/db";
import { universities } from "../src/Infrastructure/db/schema";
import { updateAndReturn } from "../src/Infrastructure/repositories/shared/mysqlWrites";
import { FacultyManagerRepository } from "../src/Infrastructure/repositories/FacultyManagerRepository";
import { SuperAdminRepository } from "../src/Infrastructure/repositories/SuperAdminRepository";
import { AssistantRepository } from "../src/Infrastructure/repositories/assistant/AssistantRepository";
import { ScoreColumnRepository } from "../src/Infrastructure/repositories/scoresheet/ScoreColumnRepository";
import { ScoreRowRepository } from "../src/Infrastructure/repositories/scoresheet/ScoreRowRepository";

// A PATCH with no fields reaches the repositories as an empty object; any write would throw.
const noWrites = (rows: unknown[]) => {
  const tx = {
    select: () => ({ from: () => ({ where: () => ({ for: async () => rows }) }) }),
    update: () => assert.fail("an empty update must not reach the database"),
  };
  return { ...tx, transaction: async (work: (handle: typeof tx) => unknown) => work(tx) } as unknown as Db;
};

test("an update with nothing to change returns the matching row untouched", async () => {
  const row = { id: 1, name: "Univerzitet" };
  assert.deepEqual(await updateAndReturn(noWrites([row]), universities, { name: undefined }, eq(universities.id, 1)), [row]);
});

test("an update with nothing to change still reports a missing row", async () => {
  assert.deepEqual(await updateAndReturn(noWrites([]), universities, {}, eq(universities.id, 1)), []);
});

test("repositories that update directly accept an empty change", async () => {
  const db = noWrites([]);
  const results = [
    await new FacultyManagerRepository(db).update(1, {}),
    await new SuperAdminRepository(db).update(1, {}),
    await new AssistantRepository(db).updateEmailPreferences(1, {}),
    await new AssistantRepository(db).updateInstitution(1, {}),
    await new ScoreColumnRepository(db).updateColumn(1, {}),
    await new ScoreRowRepository(db).updateRow(1, {}),
  ];
  assert.deepEqual(results.map((result) => result.ok), results.map(() => true));
});
