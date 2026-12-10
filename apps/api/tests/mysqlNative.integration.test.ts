import assert from "node:assert/strict";
import { test } from "node:test";
import { and, eq, sql } from "drizzle-orm";
import { int, mysqlTable, varchar } from "drizzle-orm/mysql-core";
import { insertAndReturn, updateAndReturn, deleteAndReturn } from "../src/Infrastructure/repositories/shared/mysqlWrites";
import { isDuplicateKeyError, isForeignKeyError } from "../src/shared/databaseErrors";
import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, students, subjects, courseDesigns, dataQualityRuns, dataQualityRemediationRuns, examPaperPackages } from "../src/Infrastructure/db/schema";

const probe = mysqlTable("__tapiz_write_probe", {
  id: int("id").autoincrement().primaryKey(),
  label: varchar("label", { length: 160 }).notNull().unique(),
  state: varchar("state", { length: 16 }).notNull().default("draft"),
  value: int("value").notNull().default(0),
});

test("native MySQL writes, concurrency, collation and reviewed schema constraints", { skip: !mysqlIntegrationEnabled, timeout: 30_000 }, async (t) => {
  const { db, pool, closeDb } = await mysqlTestContext();
  let created = false;
  try {
    // Refuse to overwrite any existing scratch table, even in the isolated test database.
    await pool.query("CREATE TABLE `__tapiz_write_probe` (id INT AUTO_INCREMENT PRIMARY KEY, label VARCHAR(160) NOT NULL UNIQUE, state VARCHAR(16) NOT NULL DEFAULT 'draft', value INT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin");
    created = true;
    await t.test("changed predicates return the updated row and deletes return the locked prior row", async () => {
      const row = await insertAndReturn(db, probe, { label: "Žuti ćirilica Ђ 😀" });
      assert.equal(row.value, 0);
      const updated = await updateAndReturn(db, probe, { state: "published" }, and(eq(probe.id, row.id), eq(probe.state, "draft")));
      assert.equal(updated[0]?.state, "published");
      assert.deepEqual(await updateAndReturn(db, probe, { state: "draft" }, and(eq(probe.id, row.id), eq(probe.state, "draft"))), []);
      const removed = await deleteAndReturn(db, probe, eq(probe.id, row.id));
      assert.equal(removed[0]?.label, row.label);
      assert.equal(removed[0]?.state, "published");
      assert.deepEqual(await db.select().from(probe).where(eq(probe.id, row.id)), []);
    });
    await t.test("every pooled session stores DATETIME values in UTC", async () => {
      const sessions = await Promise.all(Array.from({ length: 3 }, () => db.execute(sql`SELECT @@session.time_zone AS tz`)));
      for (const [rows] of sessions as unknown as Array<[Array<{ tz: string }>]>) assert.equal(rows[0]?.tz, "+00:00");
    });
    await t.test("parallel locked increments do not lose writes", async () => {
      const row = await insertAndReturn(db, probe, { label: "counter" });
      await Promise.all(Array.from({ length: 24 }, () => updateAndReturn(db, probe, { value: sql`${probe.value} + 1` }, eq(probe.id, row.id))));
      const [final] = await db.select().from(probe).where(eq(probe.id, row.id));
      assert.equal(final.value, 24);
    });
    await t.test("case, accents and trailing spaces retain PostgreSQL uniqueness semantics", async () => {
      for (const label of ["Ca", "ca", "Ča", "Ca "]) await insertAndReturn(db, probe, { label });
      await assert.rejects(insertAndReturn(db, probe, { label: "Ca" }), isDuplicateKeyError);
    });
    await t.test("nested write helpers roll back with their owning transaction", async () => {
      const rollback = new Error("intentional synthetic rollback");
      await assert.rejects(db.transaction(async (tx) => {
        await insertAndReturn(tx, probe, { label: "rollback" });
        throw rollback;
      }), (error) => error === rollback);
      assert.deepEqual(await db.select().from(probe).where(eq(probe.label, "rollback")), []);
    });
    await t.test("conditional uniqueness, FK actions and exam invariants are enforced by MySQL", async () => {
      const [[server]] = await pool.query<any[]>("SELECT VERSION() version");
      const checksEnforced = !String(server.version).includes("TiDB");
      const rollback = new Error("intentional schema rollback");
      await assert.rejects(db.transaction(async (tx) => {
        const owner = await insertAndReturn(tx, assistants, { email: "mysql-probe-owner@example.invalid", passwordHash: "synthetic", firstName: "Synthetic" });
        const finalizer = await insertAndReturn(tx, assistants, { email: "mysql-probe-finalizer@example.invalid", passwordHash: "synthetic", firstName: "Synthetic" });
        const subject = await insertAndReturn(tx, subjects, { assistant_id: owner.id, name: "Synthetic", code: "MYSQL-PROBE", academicYear: "2026/2027" });
        const student = { email: "mysql-probe-student@example.invalid", passwordHash: "synthetic", firstName: "Synthetic", lastName: "Probe", indexNumber: -991, enrollmentYear: 2026 };
        await insertAndReturn(tx, students, student);
        await assert.rejects(insertAndReturn(tx, students, { ...student, email: "mysql-probe-duplicate@example.invalid" }), isDuplicateKeyError);
        await insertAndReturn(tx, students, { ...student, email: "mysql-probe-override1@example.invalid", allowDuplicateIndex: true });
        await insertAndReturn(tx, students, { ...student, email: "mysql-probe-override2@example.invalid", allowDuplicateIndex: true });
        await insertAndReturn(tx, dataQualityRuns, { initiatedBy: owner.id, status: "running" });
        await assert.rejects(insertAndReturn(tx, dataQualityRuns, { initiatedBy: owner.id, status: "running" }), isDuplicateKeyError);
        await insertAndReturn(tx, dataQualityRuns, { initiatedBy: owner.id, status: "completed" });
        await insertAndReturn(tx, dataQualityRuns, { initiatedBy: owner.id, status: "completed" });
        const remediation = { createdBy: owner.id, actionCode: "synthetic", ruleVersion: "1", idempotencyKey: "mysql-native-test", requestHash: "synthetic" };
        await insertAndReturn(tx, dataQualityRemediationRuns, remediation);
        await assert.rejects(insertAndReturn(tx, dataQualityRemediationRuns, remediation), isDuplicateKeyError);
        await tx.insert(courseDesigns).values({ subjectId: subject.id, draftPlan: { prerequisites: [], estimates: [], scheduleChanges: [] }, draftBaseVersion: 1, draftAssistantId: finalizer.id, draftUpdatedAt: new Date() });
        await assert.rejects(tx.delete(assistants).where(eq(assistants.id, finalizer.id)), isForeignKeyError);
        await tx.delete(courseDesigns).where(eq(courseDesigns.subjectId, subject.id));
        const paper = { subject_id: subject.id, title: "Synthetic", bank_id: -1, seed: "test", variant_count: 1, snapshot_hash: "test", export_metadata: { answerKey: { format: "json" as const, status: "pending" as const, contentHash: "", generatedAt: null }, printPackage: { format: "json" as const, status: "pending" as const, contentHash: "", generatedAt: null } }, created_by: owner.id };
        // TiDB ignores CHECK constraints unless tidb_enable_check_constraint was on at CREATE TABLE.
        if (checksEnforced) await assert.rejects(insertAndReturn(tx, examPaperPackages, { ...paper, finalized_by: finalizer.id }));
        const finalized = await insertAndReturn(tx, examPaperPackages, { ...paper, status: "finalized", finalized_by: finalizer.id, finalized_at: new Date() });
        await tx.delete(assistants).where(eq(assistants.id, finalizer.id));
        const [preserved] = await tx.select().from(examPaperPackages).where(eq(examPaperPackages.id, finalized.id));
        assert.equal(preserved.status, "finalized");
        assert.equal(preserved.finalized_by, null);
        assert.ok(preserved.finalized_at);
        throw rollback;
      }), (error) => error === rollback);
    });
    const [[timezone]] = await pool.query<any[]>("SELECT CONVERT_TZ('2026-01-20 12:00:00', '+00:00', 'Europe/Belgrade') winter, CONVERT_TZ('2026-07-20 12:00:00', '+00:00', 'Europe/Belgrade') summer");
    assert.equal(new Date(timezone.winter).getUTCHours(), 13);
    assert.equal(new Date(timezone.summer).getUTCHours(), 14);
  } finally {
    if (created) await pool.query("DROP TABLE `__tapiz_write_probe`");
    await closeDb();
  }
});
