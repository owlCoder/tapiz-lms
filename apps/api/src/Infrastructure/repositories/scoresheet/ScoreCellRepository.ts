import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreCells } from "../../db/schema";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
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
        .onConflictDoUpdate({
          target: [scoreCells.row_id, scoreCells.column_id],
          set: { value },
        });
      return;
    });
  }

  async upsertCells(cells: ScoreCellValueDto[]): Promise<Result<void>> {
    if (cells.length === 0) return Ok(undefined);
    try {
      await this.db.insert(scoreCells)
        .values(cells.map(c => ({ row_id: c.rowId, column_id: c.columnId, value: c.value })))
        .onConflictDoUpdate({
          target: [scoreCells.row_id, scoreCells.column_id],
          // Must reference the incoming row (excluded.value), NOT scoreCells.value — the latter
          // is the existing value, which would make conflicting upserts a no-op (stale cell).
          set: { value: sql`excluded.value` },
        });
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[ScoreCellRepository.upsertCells]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}
