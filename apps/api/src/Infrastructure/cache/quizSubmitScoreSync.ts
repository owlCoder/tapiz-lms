import { sql, inArray, eq } from "drizzle-orm";
import { scoreColumns, scoreSheets } from "../db/schema";
import { ScoreColumn } from "../../Domain/models/ScoreColumn";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import type { PendingSubmission } from "./quizSubmitBuffer";
import { getFlushDbOrThrow, getFlushLogger, getFlushScoreCellRepo } from "./quizSubmitFlushContext";

export interface ScoreCellWriteResult {
  written: number;
  rowsResolved: number;
  reason?: string;
}

export interface BackfillResult {
  written: number;
  quizId: number;
  columnId: number | null;
  sheetId: number | null;
  submittedAttempts: number;
  rowsResolved: number;
  reason?: string;
}

export async function flushScoreCells(entries: PendingSubmission[]): Promise<void> {
  if (!getFlushScoreCellRepo()) return;

  const byColumn = new Map<number, PendingSubmission[]>();
  for (const entry of entries) {
    if (entry.scoreColumnId === null) continue;
    const group = byColumn.get(entry.scoreColumnId) ?? [];
    group.push(entry);
    byColumn.set(entry.scoreColumnId, group);
  }
  if (byColumn.size === 0) return;

  const db = getFlushDbOrThrow();
  const columnIds = [...byColumn.keys()];
  const colRows = await db
    .select({ col: scoreColumns, sheet: scoreSheets })
    .from(scoreColumns)
    .leftJoin(scoreSheets, eq(scoreColumns.sheet_id, scoreSheets.id))
    .where(inArray(scoreColumns.id, columnIds));

  const colMap = new Map<number, { column: ScoreColumn; sheetId: number }>();
  for (const row of colRows) {
    if (!row.sheet) continue;
    const column = Object.assign(new ScoreColumn(), row.col);
    column.sheet = Object.assign(new ScoreSheet(), row.sheet);
    colMap.set(row.col.id, { column, sheetId: row.sheet.id });
  }

  for (const [columnId, group] of byColumn) {
    const colMeta = colMap.get(columnId);
    if (!colMeta) {
      getFlushLogger().warn(`[QuizSubmitBuffer.flushScoreCells] columnId=${columnId} has no column/sheet; skipping ${group.length} score(s)`);
      continue;
    }
    await writeScoreCellsForColumn(
      colMeta.sheetId,
      columnId,
      group.map((entry) => ({ studentId: entry.studentId, score: entry.score })),
    ).catch((err) => getFlushLogger().error(`[QuizSubmitBuffer.flushScoreCells] columnId=${columnId}`, err));
  }

  const withoutColumn = entries.filter((entry) => entry.scoreColumnId === null).length;
  if (withoutColumn > 0) {
    getFlushLogger().warn(`[QuizSubmitBuffer.flushScoreCells] ${withoutColumn} submission(s) have no scoreColumnId - quiz not linked to a sheet column`);
  }
}

export async function writeScoreCellsForColumn(
  sheetId: number,
  columnId: number,
  scores: Array<{ studentId: number; score: number }>,
): Promise<ScoreCellWriteResult> {
  const scoreCellRepo = getFlushScoreCellRepo();
  if (!scoreCellRepo) return { written: 0, rowsResolved: 0, reason: "flush not configured (scoreCellRepo missing)" };
  if (scores.length === 0) return { written: 0, rowsResolved: 0 };

  const db = getFlushDbOrThrow();
  const studentIds = scores.map((score) => score.studentId);
  const studentIdArray = sql`ARRAY[${sql.join(studentIds.map((id) => sql`${id}`), sql`, `)}]::int[]`;

  await db.execute(sql`
    INSERT INTO score_rows (sheet_id, "studentId", "studentName", "indexNumber", position)
    SELECT ${sheetId}, s.id,
           s."firstName" || ' ' || s."lastName",
           s."indexNumber"::text,
           COALESCE((SELECT MAX(position) FROM score_rows WHERE sheet_id = ${sheetId}), -1)
             + ROW_NUMBER() OVER (ORDER BY s.id)
    FROM students s
    WHERE s.id = ANY(${studentIdArray})
      AND NOT EXISTS (
        SELECT 1 FROM score_rows r
        WHERE r.sheet_id = ${sheetId} AND r."studentId" = s.id
      )
  `);

  const rowsResult = await db.execute(sql`
    SELECT id AS row_id, "studentId" AS student_id
    FROM score_rows
    WHERE sheet_id = ${sheetId}
      AND "studentId" = ANY(${studentIdArray})
  `);

  const rowMap = new Map<number, number>();
  for (const row of rowsResult.rows as Array<{ row_id: number; student_id: number }>) {
    rowMap.set(Number(row.student_id), Number(row.row_id));
  }

  const cells = scores
    .map((score) => ({ rowId: rowMap.get(score.studentId), columnId, score: score.score }))
    .filter((cell): cell is { rowId: number; columnId: number; score: number } => cell.rowId !== undefined);

  const missing = scores.length - cells.length;
  if (missing > 0) {
    getFlushLogger().warn(`[QuizSubmitBuffer.writeScoreCellsForColumn] columnId=${columnId} sheetId=${sheetId}: ${missing} score(s) had no resolvable student row`);
  }

  if (cells.length === 0) {
    return { written: 0, rowsResolved: 0, reason: "no student rows resolved/created on the sheet" };
  }

  const upsertResult = await scoreCellRepo.upsertCells(
    cells.map((cell) => ({ rowId: cell.rowId, columnId: cell.columnId, value: String(cell.score) })),
  );
  if (!upsertResult.ok) {
    getFlushLogger().error(`[QuizSubmitBuffer.writeScoreCellsForColumn] upsertCells failed columnId=${columnId} sheetId=${sheetId}: ${upsertResult.error}`);
    return { written: 0, rowsResolved: cells.length, reason: `upsertCells failed: ${upsertResult.error}` };
  }
  return { written: cells.length, rowsResolved: cells.length };
}

export async function backfillScoreCellsForQuiz(quizId: number): Promise<BackfillResult> {
  const db = getFlushDbOrThrow();
  const base: BackfillResult = {
    written: 0,
    quizId,
    columnId: null,
    sheetId: null,
    submittedAttempts: 0,
    rowsResolved: 0,
  };

  const quizRows = await db.execute(sql`
    SELECT "scoreColumnId" AS column_id FROM quizzes WHERE id = ${quizId}
  `);
  const columnId = (quizRows.rows[0] as { column_id: number | null } | undefined)?.column_id ?? null;
  base.columnId = columnId;
  if (columnId === null) {
    base.reason = "quiz has no scoreColumnId (not linked to a sheet column)";
    getFlushLogger().warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
    return base;
  }

  const colRows = await db
    .select({ sheetId: scoreColumns.sheet_id })
    .from(scoreColumns)
    .where(eq(scoreColumns.id, columnId))
    .limit(1);
  const sheetId = colRows[0]?.sheetId ?? null;
  base.sheetId = sheetId;
  if (!sheetId) {
    base.reason = `scoreColumnId=${columnId} does not exist (deleted column?)`;
    getFlushLogger().warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
    return base;
  }

  const subRows = await db.execute(sql`
    SELECT DISTINCT ON (student_id) student_id, score
    FROM quiz_attempts
    WHERE quiz_id = ${quizId} AND "submittedAt" IS NOT NULL
    ORDER BY student_id, "submittedAt" DESC
  `);
  const scores = (subRows.rows as Array<{ student_id: number; score: number | null }>)
    .map((row) => ({ studentId: Number(row.student_id), score: Number(row.score ?? 0) }));
  base.submittedAttempts = scores.length;
  if (scores.length === 0) {
    base.reason = "no submitted attempts in DB for this quiz";
    return base;
  }

  const result = await writeScoreCellsForColumn(sheetId, columnId, scores);
  base.written = result.written;
  base.rowsResolved = result.rowsResolved;
  if (result.written === 0) base.reason = result.reason;
  getFlushLogger().info(`[QuizSubmitBuffer.backfill] quizId=${quizId} sheetId=${sheetId} columnId=${columnId} attempts=${scores.length} written=${result.written}`);
  return base;
}
