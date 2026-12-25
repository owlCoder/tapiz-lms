import { sql, inArray, eq, and } from "drizzle-orm";
import { scoreCells, scoreColumns, scoreSheets } from "../db/schema";
import { ScoreColumn } from "../../Domain/models/ScoreColumn";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import type { PendingSubmission } from "./quizSubmitBuffer";
import type { QuizSubmitFlushDeps } from "./quizSubmitFlushContext";

export interface ScoreCellWriteResult {
  written: number;
  rowsResolved: number;
  reason?: string;
  /** The sheet is locked, so nothing was written. The scores stay on the quiz attempts. */
  locked?: boolean;
}

export interface BackfillResult {
  written: number;
  quizId: number;
  columnId: number | null;
  sheetId: number | null;
  submittedAttempts: number;
  rowsResolved: number;
  reason?: string;
  locked?: boolean;
}

export async function flushScoreCells(entries: PendingSubmission[], deps: QuizSubmitFlushDeps): Promise<void> {
  if (!deps.scoreCellRepo) return;

  const byColumn = new Map<number, PendingSubmission[]>();
  for (const entry of entries) {
    if (entry.scoreColumnId === null) continue;
    const group = byColumn.get(entry.scoreColumnId) ?? [];
    group.push(entry);
    byColumn.set(entry.scoreColumnId, group);
  }
  if (byColumn.size === 0) return;

  const db = deps.db;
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
      deps.logger.warn(`[QuizSubmitBuffer.flushScoreCells] columnId=${columnId} has no column/sheet; skipping ${group.length} score(s)`);
      continue;
    }
    await writeScoreCellsForColumn(
      colMeta.sheetId,
      columnId,
      group.map((entry) => ({ studentId: entry.studentId, score: entry.score })),
      deps,
    ).catch((err) => deps.logger.error(`[QuizSubmitBuffer.flushScoreCells] columnId=${columnId}`, err));
  }

  const withoutColumn = entries.filter((entry) => entry.scoreColumnId === null).length;
  if (withoutColumn > 0) {
    deps.logger.warn(`[QuizSubmitBuffer.flushScoreCells] ${withoutColumn} submission(s) have no scoreColumnId - quiz not linked to a sheet column`);
  }
}

export async function writeScoreCellsForColumn(
  sheetId: number,
  columnId: number,
  scores: Array<{ studentId: number; score: number }>,
  deps: QuizSubmitFlushDeps,
  options: { onlyEmpty?: boolean } = {},
): Promise<ScoreCellWriteResult> {
  const scoreCellRepo = deps.scoreCellRepo;
  if (!scoreCellRepo) return { written: 0, rowsResolved: 0, reason: "flush not configured (scoreCellRepo missing)" };
  if (scores.length === 0) return { written: 0, rowsResolved: 0 };

  const db = deps.db;
  const [sheet] = await db.select({ isLocked: scoreSheets.isLocked }).from(scoreSheets).where(eq(scoreSheets.id, sheetId)).limit(1);
  if (sheet?.isLocked) {
    deps.logger.warn(`[QuizSubmitBuffer.writeScoreCellsForColumn] columnId=${columnId} sheetId=${sheetId}: sheet is locked, ${scores.length} score(s) not written`);
    return { written: 0, rowsResolved: 0, reason: "sheet is locked", locked: true };
  }

  const studentIds = scores.map((score) => score.studentId);
  const studentIdList = sql.join(studentIds.map((id) => sql`${id}`), sql`, `);

  await db.execute(sql`
    INSERT INTO score_rows (sheet_id, studentId, studentName, indexNumber, position)
    SELECT ${sheetId}, s.id,
           CONCAT(s.lastName, ' ', s.firstName),
           CONCAT(s.smer, ' ', s.indexNumber, '/', s.enrollmentYear),
           COALESCE((SELECT MAX(position) FROM score_rows WHERE sheet_id = ${sheetId}), -1)
             + ROW_NUMBER() OVER (ORDER BY s.id)
    FROM students s
    WHERE s.id IN (${studentIdList})
      AND NOT EXISTS (
        SELECT 1 FROM score_rows r
        WHERE r.sheet_id = ${sheetId} AND r.studentId = s.id
      )
  `);

  const [rowsResult] = await db.execute(sql`
    SELECT id AS row_id, studentId AS student_id
    FROM score_rows
    WHERE sheet_id = ${sheetId}
      AND studentId IN (${studentIdList})
  `);

  const rowMap = new Map<number, number>();
  for (const row of rowsResult as unknown as Array<{ row_id: number; student_id: number }>) {
    rowMap.set(Number(row.student_id), Number(row.row_id));
  }

  let cells = scores
    .map((score) => ({ rowId: rowMap.get(score.studentId), columnId, score: score.score }))
    .filter((cell): cell is { rowId: number; columnId: number; score: number } => cell.rowId !== undefined);

  const missing = scores.length - cells.length;
  if (missing > 0) {
    deps.logger.warn(`[QuizSubmitBuffer.writeScoreCellsForColumn] columnId=${columnId} sheetId=${sheetId}: ${missing} score(s) had no resolvable student row`);
  }
  const rowsResolved = cells.length;

  if (options.onlyEmpty && cells.length > 0) {
    const filled = await db.select({ rowId: scoreCells.row_id }).from(scoreCells).where(and(
      eq(scoreCells.column_id, columnId),
      inArray(scoreCells.row_id, cells.map((cell) => cell.rowId)),
      sql`trim(${scoreCells.value}) <> ''`,
    ));
    const filledRows = new Set(filled.map((cell) => cell.rowId));
    cells = cells.filter((cell) => !filledRows.has(cell.rowId));
    if (cells.length === 0) return { written: 0, rowsResolved };
  }

  if (cells.length === 0) {
    return { written: 0, rowsResolved: 0, reason: "no student rows resolved/created on the sheet" };
  }

  const upsertResult = await scoreCellRepo.upsertCells(
    cells.map((cell) => ({ rowId: cell.rowId, columnId: cell.columnId, value: String(cell.score) })),
    { source: "quiz", changedBy: null },
  );
  if (!upsertResult.ok) {
    deps.logger.error(`[QuizSubmitBuffer.writeScoreCellsForColumn] upsertCells failed columnId=${columnId} sheetId=${sheetId}: ${upsertResult.error}`);
    return { written: 0, rowsResolved: cells.length, reason: `upsertCells failed: ${upsertResult.error}` };
  }
  return { written: cells.length, rowsResolved };
}

export async function backfillScoreCellsForQuiz(
  quizId: number,
  deps: QuizSubmitFlushDeps,
  options: { onlyEmpty?: boolean } = {},
): Promise<BackfillResult> {
  const db = deps.db;
  const base: BackfillResult = {
    written: 0,
    quizId,
    columnId: null,
    sheetId: null,
    submittedAttempts: 0,
    rowsResolved: 0,
  };

  const [quizRows] = await db.execute(sql`
    SELECT scoreColumnId AS column_id FROM quizzes WHERE id = ${quizId}
  `);
  const columnId = (quizRows as unknown as Array<{ column_id: number | null }>)[0]?.column_id ?? null;
  base.columnId = columnId;
  if (columnId === null) {
    base.reason = "quiz has no scoreColumnId (not linked to a sheet column)";
    deps.logger.warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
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
    deps.logger.warn(`[QuizSubmitBuffer.backfill] quizId=${quizId} ${base.reason}`);
    return base;
  }

  const [subRows] = await db.execute(sql`
    SELECT student_id, score
    FROM (
      SELECT student_id, score,
             ROW_NUMBER() OVER (PARTITION BY student_id ORDER BY submittedAt DESC) AS rn
      FROM quiz_attempts
      WHERE quiz_id = ${quizId} AND submittedAt IS NOT NULL
    ) latest
    WHERE rn = 1
  `);
  const scores = (subRows as unknown as Array<{ student_id: number; score: number | null }>)
    .map((row) => ({ studentId: Number(row.student_id), score: Number(row.score ?? 0) }));
  base.submittedAttempts = scores.length;
  if (scores.length === 0) {
    base.reason = "no submitted attempts in DB for this quiz";
    return base;
  }

  const result = await writeScoreCellsForColumn(sheetId, columnId, scores, deps, options);
  base.locked = result.locked;
  base.written = result.written;
  base.rowsResolved = result.rowsResolved;
  if (result.written === 0) base.reason = result.reason;
  deps.logger.info(`[QuizSubmitBuffer.backfill] quizId=${quizId} sheetId=${sheetId} columnId=${columnId} attempts=${scores.length} written=${result.written}`);
  return base;
}
