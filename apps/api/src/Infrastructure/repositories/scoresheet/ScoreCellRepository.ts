import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistants, scoreCellChanges, scoreCells, scoreColumns, scoreRows } from "../../db/schema";
import { IScoreCellRepository, ScoreCellScope } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { ScoreCellValueDto } from "../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { ScoreChangeDto, ScoreChangeOrigin, ScoreChangeSource } from "../../../Domain/dto/scoresheet/ScoreChangeDto";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function isMissingTable(error: unknown): boolean {
  const driver = (error as { cause?: unknown }).cause ?? error;
  return (driver as { errno?: number }).errno === 1146;
}

export class ScoreCellRepository implements IScoreCellRepository {
  constructor(private readonly db: Db) {}

  upsertCell(rowId: number, columnId: number, value: string, origin: ScoreChangeOrigin): Promise<Result<void>> {
    return this.upsertCells([{ rowId, columnId, value }], origin);
  }

  async upsertCells(cells: ScoreCellValueDto[], origin: ScoreChangeOrigin): Promise<Result<void>> {
    if (cells.length === 0) return Ok(undefined);
    try {
      await this.db.transaction(async (tx) => {
        const changes = await this.describeChanges(tx, cells, origin);
        await tx.insert(scoreCells)
          .values(cells.map(c => ({ row_id: c.rowId, column_id: c.columnId, value: c.value })))
          .onDuplicateKeyUpdate({
            // VALUES(value) reads the incoming MySQL insert value; assigning the existing column
            // here would leave stale grades when a submission retries an already-created cell.
            set: { value: sql`VALUES(value)` },
          });
        if (changes.length > 0) await this.recordChanges(tx, changes);
      });
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[ScoreCellRepository.upsertCells]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  /** The cells that are about to differ from what is stored, read before they are written. */
  private async describeChanges(tx: Tx, cells: ScoreCellValueDto[], origin: ScoreChangeOrigin) {
    const rowIds = [...new Set(cells.map(c => c.rowId))];
    const columnIds = [...new Set(cells.map(c => c.columnId))];
    const stored = await tx.select({
      rowId: scoreRows.id,
      columnId: scoreColumns.id,
      sheetId: scoreRows.sheet_id,
      studentId: scoreRows.studentId,
      indexNumber: scoreRows.indexNumber,
      columnName: scoreColumns.name,
      value: scoreCells.value,
    })
      .from(scoreRows)
      .innerJoin(scoreColumns, eq(scoreColumns.sheet_id, scoreRows.sheet_id))
      .leftJoin(scoreCells, and(eq(scoreCells.row_id, scoreRows.id), eq(scoreCells.column_id, scoreColumns.id)))
      .where(and(inArray(scoreRows.id, rowIds), inArray(scoreColumns.id, columnIds)));
    const byCell = new Map(stored.map(cell => [`${cell.rowId}:${cell.columnId}`, cell]));

    return cells.flatMap(({ rowId, columnId, value }) => {
      const before = byCell.get(`${rowId}:${columnId}`);
      if (!before || (before.value ?? "") === (value ?? "")) return [];
      const { value: oldValue, ...where } = before;
      return [{ ...where, oldValue, newValue: value, source: origin.source, changedBy: origin.changedBy }];
    });
  }

  private async recordChanges(tx: Tx, changes: (typeof scoreCellChanges.$inferInsert)[]): Promise<void> {
    try {
      await tx.insert(scoreCellChanges).values(changes);
    } catch (e) {
      // Code can reach production before its migration does; entering grades must keep working.
      // Any other failure rolls the grade back, so a change is never stored without its record.
      if (!isMissingTable(e)) throw e;
      getAppLogger().warn("[ScoreCellRepository] score_cell_changes is missing; run the migration to keep point history");
    }
  }

  listChanges(sheetId: number, rowId: number | undefined, limit: number): Promise<Result<ScoreChangeDto[]>> {
    return repoTry("ScoreCellRepository.listChanges", MessageCode.INTERNAL_ERROR, async () => {
      try {
        const rows = await this.db.select({
          id: scoreCellChanges.id,
          rowId: scoreCellChanges.rowId,
          columnId: scoreCellChanges.columnId,
          columnName: scoreCellChanges.columnName,
          indexNumber: scoreCellChanges.indexNumber,
          studentName: scoreRows.studentName,
          oldValue: scoreCellChanges.oldValue,
          newValue: scoreCellChanges.newValue,
          source: scoreCellChanges.source,
          changedByFirstName: assistants.firstName,
          changedByLastName: assistants.lastName,
          changedAt: scoreCellChanges.changedAt,
        })
          .from(scoreCellChanges)
          .leftJoin(scoreRows, eq(scoreRows.id, scoreCellChanges.rowId))
          .leftJoin(assistants, eq(assistants.id, scoreCellChanges.changedBy))
          .where(and(
            eq(scoreCellChanges.sheetId, sheetId),
            rowId === undefined ? undefined : eq(scoreCellChanges.rowId, rowId),
          ))
          .orderBy(desc(scoreCellChanges.id))
          .limit(limit);
        return rows.map(({ changedByFirstName, changedByLastName, source, changedAt, ...change }) => ({
          ...change,
          changedAt: changedAt.toISOString(),
          source: source as ScoreChangeSource,
          changedByName: changedByFirstName === null ? null : `${changedByFirstName} ${changedByLastName ?? ""}`.trim(),
        }));
      } catch (e) {
        if (isMissingTable(e)) return [];
        throw e;
      }
    });
  }

  hasValues(scope: ScoreCellScope): Promise<Result<boolean>> {
    return repoTry("ScoreCellRepository.hasValues", MessageCode.INTERNAL_ERROR, async () => {
      const inScope = "rowId" in scope ? eq(scoreCells.row_id, scope.rowId)
        : "columnId" in scope ? eq(scoreCells.column_id, scope.columnId)
        : eq(scoreRows.sheet_id, scope.sheetId);
      const rows = await this.db.select({ id: scoreCells.id })
        .from(scoreCells)
        .innerJoin(scoreRows, eq(scoreCells.row_id, scoreRows.id))
        // NULL and blank cells hold nothing; "0" is a grade and counts.
        .where(and(inScope, sql`trim(${scoreCells.value}) <> ''`))
        .limit(1);
      return rows.length > 0;
    });
  }
}
