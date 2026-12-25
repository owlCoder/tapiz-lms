import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";

import { mysqlIntegrationEnabled, mysqlTestContext } from "./helpers/mysqlTestContext";
import { assistants, scoreCellChanges, scoreCells, scoreColumns, scoreRows, scoreSheets, students, subjects } from "../src/Infrastructure/db/schema";

// Quiz results write into the score sheet on their own, so they must not undo what a teacher did.
test("quiz score sync leaves hand-corrected grades and locked sheets alone", { skip: !mysqlIntegrationEnabled }, async () => {
  const { db, closeDb } = await mysqlTestContext();
  const { writeScoreCellsForColumn } = await import("../src/Infrastructure/cache/quizSubmitScoreSync");
  const { ScoreCellRepository } = await import("../src/Infrastructure/repositories/scoresheet/ScoreCellRepository");
  const deps = { db, scoreCellRepo: new ScoreCellRepository(db), logger: { info() {}, warn() {}, error() {}, debug() {} } };
  const label = `quiz-sync-${randomUUID().slice(0, 8)}`;
  let assistantId: number | undefined;
  let subjectId: number | undefined;
  let sheetId: number | undefined;
  const studentIds: number[] = [];
  try {
    [{ id: assistantId }] = await db.insert(assistants).values({
      email: `${label}@example.invalid`, passwordHash: "synthetic-test-only", firstName: "Synthetic", lastName: "Assistant",
    }).$returningId();
    [{ id: subjectId }] = await db.insert(subjects).values({
      name: label, code: label, academicYear: "2098/2099", assistant_id: assistantId!,
    }).$returningId();
    const base = Number.parseInt(randomUUID().replace(/-/g, "").slice(-7), 16);
    for (const [offset, firstName] of ["Ana", "Mila"].entries()) {
      const [student] = await db.insert(students).values({
        email: `${label}-${offset}@example.invalid`, passwordHash: "synthetic-test-only",
        firstName, lastName: "Perić", smer: "PR", indexNumber: base + offset, enrollmentYear: 2098,
      }).$returningId();
      studentIds.push(student.id);
    }
    const [ana, mila] = studentIds;
    [{ id: sheetId }] = await db.insert(scoreSheets).values({
      name: label, subject_id: subjectId!, assistant_id: assistantId!, academicYear: "2098/2099",
    }).$returningId();
    const [column] = await db.insert(scoreColumns).values({ name: "Kviz", sheet_id: sheetId! }).$returningId();
    const [anaRow] = await db.insert(scoreRows).values({ sheet_id: sheetId!, studentId: ana }).$returningId();
    await db.insert(scoreCells).values({ row_id: anaRow.id, column_id: column.id, value: "9.5" });

    const scores = [{ studentId: ana, score: 4 }, { studentId: mila, score: 7 }];
    const values = async () => {
      const rows = await db.select({ studentId: scoreRows.studentId, name: scoreRows.studentName, index: scoreRows.indexNumber, value: scoreCells.value })
        .from(scoreRows).leftJoin(scoreCells, eq(scoreCells.row_id, scoreRows.id)).where(eq(scoreRows.sheet_id, sheetId!));
      return new Map(rows.map((row) => [row.studentId, row]));
    };

    // Automatic backfill: fills the missing grade and keeps the corrected one.
    await writeScoreCellsForColumn(sheetId!, column.id, scores, deps, { onlyEmpty: true });
    let sheet = await values();
    assert.equal(sheet.get(ana)?.value, "9.5");
    assert.equal(sheet.get(mila)?.value, "7");
    // A row the sync creates reads like every other row.
    assert.equal(sheet.get(mila)?.name, "Perić Mila");
    assert.equal(sheet.get(mila)?.index, `PR ${base + 1}/2098`);

    // A locked sheet is not written, not even by an explicit sync.
    await db.update(scoreSheets).set({ isLocked: true }).where(eq(scoreSheets.id, sheetId!));
    const locked = await writeScoreCellsForColumn(sheetId!, column.id, scores, deps);
    assert.equal(locked.locked, true);
    assert.equal(locked.written, 0);
    sheet = await values();
    assert.equal(sheet.get(ana)?.value, "9.5");

    // Unlocked, the explicit sync writes the quiz results again.
    await db.update(scoreSheets).set({ isLocked: false }).where(eq(scoreSheets.id, sheetId!));
    await writeScoreCellsForColumn(sheetId!, column.id, scores, deps);
    assert.equal((await values()).get(ana)?.value, "4");

    // A teacher's correction is recorded with their name; rewriting the same value is not a change.
    const repo = deps.scoreCellRepo;
    await repo.upsertCell(anaRow.id, column.id, "5", { source: "manual", changedBy: assistantId! });
    await repo.upsertCell(anaRow.id, column.id, "5", { source: "manual", changedBy: assistantId! });
    const history = await repo.listChanges(sheetId!, anaRow.id, 50);
    assert.ok(history.ok);
    assert.deepEqual(
      history.value.map((change) => [change.oldValue, change.newValue, change.source, change.changedByName]),
      [["4", "5", "manual", "Synthetic Assistant"], ["9.5", "4", "quiz", null]],
    );
    const whole = await repo.listChanges(sheetId!, undefined, 50);
    assert.ok(whole.ok);
    assert.equal(whole.value.length, 3);

    // Points are retained for years: removing the sheet must not take the history with it.
    await db.delete(scoreSheets).where(eq(scoreSheets.id, sheetId!));
    const kept = await db.select({ id: scoreCellChanges.id }).from(scoreCellChanges).where(eq(scoreCellChanges.sheetId, sheetId!));
    assert.equal(kept.length, 3);
  } finally {
    if (sheetId) {
      await db.delete(scoreCellChanges).where(eq(scoreCellChanges.sheetId, sheetId));
      await db.delete(scoreSheets).where(eq(scoreSheets.id, sheetId));
    }
    if (subjectId) await db.delete(subjects).where(eq(subjects.id, subjectId));
    if (studentIds.length) await db.delete(students).where(inArray(students.id, studentIds));
    if (assistantId) await db.delete(assistants).where(eq(assistants.id, assistantId));
    await closeDb();
  }
});
