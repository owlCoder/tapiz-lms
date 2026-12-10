import { and, eq, desc, asc, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreSheets, scoreColumns, scoreRows, scoreCells, subjects } from "../../db/schema";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { ScoreCell } from "../../../Domain/models/ScoreCell";
import { Subject } from "../../../Domain/models/Subject";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

export class ScoreSheetBaseRepository implements IScoreSheetBaseRepository {
  constructor(private readonly db: Db) {}

  listBySubject(subjectId: number, limit = 50): Promise<Result<ScoreSheet[]>> {
    return repoTry("ScoreSheetBaseRepository.listBySubject", MessageCode.INTERNAL_ERROR, async () => {
      // Limit SHEETS, not joined rows. The old query joined columns then applied LIMIT to the
      // flattened sheet×column rows, so sheets with many columns got their columns truncated
      // (e.g. a quiz's linked column missing from the picker).
      const sheetRows = await this.db
        .select()
        .from(scoreSheets)
        .where(eq(scoreSheets.subject_id, subjectId))
        .orderBy(desc(scoreSheets.id))
        .limit(limit);

      const sheetMap = new Map<number, ScoreSheet>();
      for (const r of sheetRows) {
        const s = Object.assign(new ScoreSheet(), r);
        s.columns = [];
        sheetMap.set(r.id, s);
      }
      if (sheetMap.size === 0) return [];

      const cols = await this.db
        .select()
        .from(scoreColumns)
        .where(inArray(scoreColumns.sheet_id, Array.from(sheetMap.keys())))
        .orderBy(asc(scoreColumns.position));
      for (const c of cols) {
        sheetMap.get(c.sheet_id)?.columns.push(Object.assign(new ScoreColumn(), c));
      }

      return Array.from(sheetMap.values());
    });
  }

  getSheetHeader(sheetId: number): Promise<Result<ScoreSheet | null>> {
    return repoTry("ScoreSheetBaseRepository.getSheetHeader", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ sheet: scoreSheets, subject: subjects })
        .from(scoreSheets).leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreSheets.id, sheetId)).limit(1);
      if (!rows[0]) return null;
      const sheet = Object.assign(new ScoreSheet(), rows[0].sheet);
      if (rows[0].subject) sheet.subject = Object.assign(new Subject(), rows[0].subject);
      return sheet;
    });
  }

  getSheetFull(sheetId: number, options: { onlyStudentId?: number } = {}): Promise<Result<ScoreSheet | null>> {
    return repoTry("ScoreSheetBaseRepository.getSheetFull", MessageCode.INTERNAL_ERROR, async () => {
      const sheetRows = await this.db.select({ sheet: scoreSheets, subject: subjects })
        .from(scoreSheets).leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreSheets.id, sheetId)).limit(1);
      if (!sheetRows[0]) return null;

      const { onlyStudentId } = options;
      const rowFilter = onlyStudentId === undefined
        ? eq(scoreRows.sheet_id, sheetId)
        : and(eq(scoreRows.sheet_id, sheetId), eq(scoreRows.studentId, onlyStudentId));
      const studentCells = onlyStudentId === undefined ? sql`` : sql` AND sr.studentId = ${onlyStudentId}`;

      const [cols, rows, cellsResultTuple] = await Promise.all([
        this.db.select().from(scoreColumns).where(eq(scoreColumns.sheet_id, sheetId)).orderBy(asc(scoreColumns.position)),
        this.db.select().from(scoreRows).where(rowFilter).orderBy(asc(scoreRows.position)),
        this.db.execute(sql`SELECT sc.* FROM score_cells sc INNER JOIN score_rows sr ON sc.row_id = sr.id WHERE sr.sheet_id = ${sheetId}${studentCells}`),
      ]);
      const [cellsResult] = cellsResultTuple as unknown as [(typeof scoreCells.$inferSelect)[], unknown];
      const cells = cellsResult;

      const sheet = Object.assign(new ScoreSheet(), sheetRows[0].sheet);
      if (sheetRows[0].subject) sheet.subject = Object.assign(new Subject(), sheetRows[0].subject);

      const colMap = new Map(cols.map(c => [c.id, Object.assign(new ScoreColumn(), c)]));
      sheet.columns = Array.from(colMap.values());

      const cellsByRow = new Map<number, (typeof scoreCells.$inferSelect)[]>();
      for (const c of cells) {
        const list = cellsByRow.get((c as { row_id?: number }).row_id!);
        if (list) list.push(c);
        else cellsByRow.set((c as { row_id?: number }).row_id!, [c]);
      }

      sheet.rows = rows.map(r => {
        const row = Object.assign(new ScoreRow(), r);
        row.cells = (cellsByRow.get(r.id) ?? []).map((c) => {
          const cell = Object.assign(new ScoreCell(), c);
          const col = colMap.get((c as { column_id?: number }).column_id!);
          if (col) cell.column = col;
          return cell;
        });
        return row;
      });
      return sheet;
    });
  }

  async createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>> {
    const subjectId = data.subject?.id ?? (data as unknown as { subject_id?: number }).subject_id;
    const assistantId = data.assistant?.id ?? (data as unknown as { assistant_id?: number }).assistant_id;
    if (!subjectId || !assistantId)
      return ErrCode(MessageCode.SUBJECT_AND_ASSISTANT_REQUIRED);

    try {
      const row = await insertAndReturn(this.db, scoreSheets, {
        name: data.name!,
        academicYear: data.academicYear ?? "",
        isActive: data.isActive ?? true,
        subject_id: subjectId,
        assistant_id: assistantId,
      });
      return Ok(Object.assign(new ScoreSheet(), row));
    } catch (e) {
      getAppLogger().error("[ScoreSheetBaseRepository.createSheet]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  deleteSheet(sheetId: number): Promise<Result<void>> {
    return repoTry("ScoreSheetBaseRepository.deleteSheet", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(scoreSheets).where(eq(scoreSheets.id, sheetId));
      return;
    });
  }

  renameSheet(sheetId: number, name: string): Promise<Result<void>> {
    return repoTry("ScoreSheetBaseRepository.renameSheet", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(scoreSheets).set({ name, updatedAt: new Date() }).where(eq(scoreSheets.id, sheetId));
      return;
    });
  }

  setLocked(sheetId: number, locked: boolean): Promise<Result<void>> {
    return repoTry("ScoreSheetBaseRepository.setLocked", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(scoreSheets).set({ isLocked: locked, updatedAt: new Date() }).where(eq(scoreSheets.id, sheetId));
      return;
    });
  }
}
