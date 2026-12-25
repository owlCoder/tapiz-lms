import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreCells, scoreRows } from "../../db/schema";
import { IScoreCellRepository, ScoreCellScope } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { ScoreCellValueDto } from "../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";

export class ScoreCellRepository implements IScoreCellRepository {
  constructor(private readonly db: Db) {}

  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>> {
    return repoTry("ScoreCellRepository.upsertCell", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(scoreCells)
        .values({ row_id: rowId, column_id: columnId, value })
        .onDuplicateKeyUpdate({ set: { value: sql`VALUES(value)` } });
      return;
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

  async upsertCells(cells: ScoreCellValueDto[]): Promise<Result<void>> {
    if (cells.length === 0) return Ok(undefined);
    try {
      await this.db.insert(scoreCells)
        .values(cells.map(c => ({ row_id: c.rowId, column_id: c.columnId, value: c.value })))
        .onDuplicateKeyUpdate({
          // VALUES(value) reads the incoming MySQL insert value; assigning the existing column
          // here would leave stale grades when a submission retries an already-created cell.
          set: { value: sql`VALUES(value)` },
        });
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[ScoreCellRepository.upsertCells]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}
