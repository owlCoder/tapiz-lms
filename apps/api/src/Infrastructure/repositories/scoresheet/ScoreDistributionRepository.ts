import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  IScoreDistributionRepository, ScoreColumnDefinition, ScoreCellValueRow
} from "../../../Domain/repositories/scoresheet/IScoreDistributionRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { repoTry } from "../repoTry";

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export class ScoreDistributionRepository implements IScoreDistributionRepository {
  constructor(private readonly db: Db) {}

  getColumnsBySheet(sheetId: number): Promise<Result<ScoreColumnDefinition[]>> {
    return repoTry("ScoreDistributionRepository.getColumnsBySheet", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(
        sql`SELECT id AS "columnId", name AS "columnName", "maxPoints", "passThreshold"
            FROM score_columns
            WHERE sheet_id = ${sheetId} AND type IN ('number', 'formula')
            ORDER BY position ASC`,
      );
      const columns = (result.rows as Array<Record<string, unknown>>).map((r) => ({
        columnId: toNumberSafe(r.columnId),
        columnName: String(r.columnName ?? ""),
        maxPoints: r.maxPoints == null ? null : Number(r.maxPoints),
        passThreshold: r.passThreshold == null ? null : Number(r.passThreshold),
      }));
      return columns;
    });
  }

  async getNumericCellValues(sheetId: number, columnIds: number[]): Promise<Result<ScoreCellValueRow[]>> {
    if (columnIds.length === 0) return Ok([]);
    try {
      // Plain JS arrays aren't auto-serialized as Postgres arrays by drizzle's `sql` tag — build an
      // explicit ARRAY[...] literal (same pattern as FacultyAnalyticsRepository.ts) for ANY() to work.
      const columnIdsSql = sql`ARRAY[${sql.join(columnIds.map((id) => sql`${id}`), sql`, `)}]::int[]`;
      const result = await this.db.execute(
        sql`SELECT sc.column_id AS "columnId", sc.value AS "value"
            FROM score_cells sc
            JOIN score_rows sr ON sr.id = sc.row_id
            WHERE sr.sheet_id = ${sheetId}
              AND sc.column_id = ANY(${columnIdsSql})
              AND sc.value ~ '^-?[0-9]+(\\.[0-9]+)?$'`,
      );
      const rows = (result.rows as Array<Record<string, unknown>>).map((r) => ({
        columnId: toNumberSafe(r.columnId),
        value: String(r.value ?? ""),
      }));
      return Ok(rows);
    } catch (e) {
      getAppLogger().error("[ScoreDistributionRepository.getNumericCellValues]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  getRowCount(sheetId: number): Promise<Result<number>> {
    return repoTry("ScoreDistributionRepository.getRowCount", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(
        sql`SELECT COUNT(*)::int AS "rowCount" FROM score_rows WHERE sheet_id = ${sheetId}`,
      );
      const row = result.rows[0] as { rowCount: number } | undefined;
      return toNumberSafe(row?.rowCount);
    });
  }
}
