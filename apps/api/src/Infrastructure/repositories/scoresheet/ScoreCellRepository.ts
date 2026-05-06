import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreCells } from "../../db/schema";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";

export class ScoreCellRepository implements IScoreCellRepository {
  constructor(private readonly db: Db) {}

  async upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>> {
    try {
      await this.db.insert(scoreCells)
        .values({ row_id: rowId, column_id: columnId, value })
        .onConflictDoUpdate({
          target: [scoreCells.row_id, scoreCells.column_id],
          set: { value },
        });
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju ćelije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
