import { eq, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreColumns, scoreSheets, subjects, quizzes, practicalActivities, projectTeams } from "../../db/schema";
import { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { Subject } from "../../../Domain/models/Subject";
import { IScoreColumnRepository, NewColumnRow } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

export class ScoreColumnRepository implements IScoreColumnRepository {
  constructor(private readonly db: Db) {}

  async addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>> {
    const sheetId = data.sheet?.id ?? (data as unknown as { sheet_id?: number }).sheet_id;
    if (!sheetId) return ErrCode(MessageCode.SHEET_ID_REQUIRED);

    try {
      const [row] = await this.db.insert(scoreColumns).values({
        name: data.name!, type: (data.type ?? "number") as typeof scoreColumns.$inferInsert["type"],
        formula: data.formula ?? null, position: data.position ?? 0,
        maxPoints: data.maxPoints ?? null, passThreshold: data.passThreshold ?? null,
        isHidden: data.isHidden ?? false,
        sheet_id: sheetId,
      }).returning();
      return Ok(Object.assign(new ScoreColumn(), row));
    } catch {
      return Err("Greška pri dodavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addColumns(sheetId: number, cols: NewColumnRow[]): Promise<Result<ScoreColumn[]>> {
    if (cols.length === 0) return Ok([]);
    try {
      // Single multi-row INSERT; Postgres RETURNING preserves VALUES order, so the result
      // array lines up index-for-index with `cols` (the template-clone idMap relies on this).
      const rows = await this.db.insert(scoreColumns).values(
        cols.map((c) => ({
          name: c.name, type: c.type as typeof scoreColumns.$inferInsert["type"],
          formula: c.formula, position: c.position,
          maxPoints: c.maxPoints, passThreshold: c.passThreshold,
          isHidden: c.isHidden,
          studentVisible: c.studentVisible ?? true, releaseAt: c.releaseAt ?? null,
          sheet_id: sheetId,
        })),
      ).returning();
      return Ok(rows.map((row) => Object.assign(new ScoreColumn(), row)));
    } catch {
      return Err("Greška pri dodavanju kolona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setFormulas(entries: Array<{ colId: number; formula: string }>): Promise<Result<void>> {
    if (entries.length === 0) return Ok(undefined);
    try {
      const caseExpr = sql`CASE ${sql.join(
        entries.map((e) => sql`WHEN ${scoreColumns.id} = ${e.colId} THEN ${e.formula}`),
        sql` `,
      )} END`;
      await this.db.update(scoreColumns)
        .set({ formula: caseExpr })
        .where(inArray(scoreColumns.id, entries.map((e) => e.colId)));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju formula", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>> {
    try {
      await this.db.update(scoreColumns).set(updates as Partial<typeof scoreColumns.$inferInsert>).where(eq(scoreColumns.id, colId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderColumns(orderedIds: number[]): Promise<Result<void>> {
    if (orderedIds.length === 0) return Ok(undefined);
    try {
      const caseExpr = sql`CASE ${sql.join(
        orderedIds.map((id, i) => sql`WHEN ${scoreColumns.id} = ${id} THEN ${i}::int`),
        sql` `,
      )} END`;
      await this.db.update(scoreColumns)
        .set({ position: caseExpr })
        .where(inArray(scoreColumns.id, orderedIds));
      return Ok(undefined);
    } catch {
      return Err("Greška pri redosledu kolona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteColumn(colId: number): Promise<Result<void>> {
    try {
      // quizzes/practical_activities/project_teams reference scoreColumnId WITHOUT a FK, so
      // deleting the column would leave them pointing at a non-existent column. Clear those
      // pointers in the same transaction so they don't dangle (their grades' cells cascade-delete
      // regardless).
      await this.db.transaction(async (tx) => {
        await tx.update(quizzes).set({ scoreColumnId: null }).where(eq(quizzes.scoreColumnId, colId));
        await tx.update(practicalActivities).set({ scoreColumnId: null }).where(eq(practicalActivities.scoreColumnId, colId));
        await tx.update(projectTeams).set({ scoreColumnId: null }).where(eq(projectTeams.scoreColumnId, colId));
        await tx.delete(scoreColumns).where(eq(scoreColumns.id, colId));
      });
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findColumnById(colId: number): Promise<Result<ScoreColumn | null>> {
    try {
      const rows = await this.db.select({ col: scoreColumns, sheet: scoreSheets, subject: subjects })
        .from(scoreColumns)
        .leftJoin(scoreSheets, eq(scoreColumns.sheet_id, scoreSheets.id))
        .leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreColumns.id, colId)).limit(1);
      if (!rows[0]) return Ok(null);
      const col = Object.assign(new ScoreColumn(), rows[0].col);
      if (rows[0].sheet) {
        col.sheet = Object.assign(new ScoreSheet(), rows[0].sheet);
        if (rows[0].subject) col.sheet.subject = Object.assign(new Subject(), rows[0].subject);
      }
      return Ok(col);
    } catch {
      return Err("Greška pri učitavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
