import { eq, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreColumns, scoreSheets, subjects, quizzes, practicalActivities, projectTeams } from "../../db/schema";
import { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { Subject } from "../../../Domain/models/Subject";
import { IScoreColumnRepository, NewColumnRow } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { hasUpdateValues, insertAndReturn } from "../shared/mysqlWrites";

export class ScoreColumnRepository implements IScoreColumnRepository {
  constructor(private readonly db: Db) {}

  async addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>> {
    const sheetId = data.sheet?.id ?? (data as unknown as { sheet_id?: number }).sheet_id;
    if (!sheetId) return ErrCode(MessageCode.SHEET_ID_REQUIRED);

    try {
      const row = await insertAndReturn(this.db, scoreColumns, {
        name: data.name!, type: (data.type ?? "number") as typeof scoreColumns.$inferInsert["type"],
        formula: data.formula ?? null, position: data.position ?? 0,
        maxPoints: data.maxPoints ?? null, passThreshold: data.passThreshold ?? null,
        isHidden: data.isHidden ?? false,
        sheet_id: sheetId,
      });
      return Ok(Object.assign(new ScoreColumn(), row));
    } catch (e) {
      getAppLogger().error("[ScoreColumnRepository.addColumn]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async addColumns(sheetId: number, cols: NewColumnRow[]): Promise<Result<ScoreColumn[]>> {
    if (cols.length === 0) return Ok([]);
    try {
      // Capture each generated id directly in one transaction. The caller relies on order when it
      // binds newly inserted columns to source columns; MySQL doesn't return rows per VALUES item.
      const rows = await this.db.transaction(async (tx) => {
        const insertedRows: Array<typeof scoreColumns.$inferSelect> = [];
        for (const c of cols) {
          const ids = await tx.insert(scoreColumns).values({
          name: c.name, type: c.type as typeof scoreColumns.$inferInsert["type"],
          formula: c.formula, position: c.position,
          maxPoints: c.maxPoints, passThreshold: c.passThreshold,
          isHidden: c.isHidden,
          studentVisible: c.studentVisible ?? true, releaseAt: c.releaseAt ?? null,
          sheet_id: sheetId,
          }).$returningId();
          const [row] = await tx.select().from(scoreColumns).where(eq(scoreColumns.id, ids[0]!.id)).limit(1);
          if (!row) throw new Error("Inserted score column could not be read back");
          insertedRows.push(row);
        }
        return insertedRows;
      });
      return Ok(rows.map((row) => Object.assign(new ScoreColumn(), row)));
    } catch (e) {
      getAppLogger().error("[ScoreColumnRepository.addColumns]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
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
    } catch (e) {
      getAppLogger().error("[ScoreColumnRepository.setFormulas]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>> {
    return repoTry("ScoreColumnRepository.updateColumn", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(updates)) await this.db.update(scoreColumns).set(updates as Partial<typeof scoreColumns.$inferInsert>).where(eq(scoreColumns.id, colId));
      return;
    });
  }

  async reorderColumns(orderedIds: number[]): Promise<Result<void>> {
    if (orderedIds.length === 0) return Ok(undefined);
    try {
      const caseExpr = sql`CASE ${sql.join(
        orderedIds.map((id, i) => sql`WHEN ${scoreColumns.id} = ${id} THEN ${i}`),
        sql` `,
      )} END`;
      await this.db.update(scoreColumns)
        .set({ position: caseExpr })
        .where(inArray(scoreColumns.id, orderedIds));
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[ScoreColumnRepository.reorderColumns]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  deleteColumn(colId: number): Promise<Result<void>> {
    return repoTry("ScoreColumnRepository.deleteColumn", MessageCode.INTERNAL_ERROR, async () => {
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
      return;
    });
  }

  findColumnById(colId: number): Promise<Result<ScoreColumn | null>> {
    return repoTry("ScoreColumnRepository.findColumnById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ col: scoreColumns, sheet: scoreSheets, subject: subjects })
        .from(scoreColumns)
        .leftJoin(scoreSheets, eq(scoreColumns.sheet_id, scoreSheets.id))
        .leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreColumns.id, colId)).limit(1);
      if (!rows[0]) return null;
      const col = Object.assign(new ScoreColumn(), rows[0].col);
      if (rows[0].sheet) {
        col.sheet = Object.assign(new ScoreSheet(), rows[0].sheet);
        if (rows[0].subject) col.sheet.subject = Object.assign(new Subject(), rows[0].subject);
      }
      return col;
    });
  }
}
