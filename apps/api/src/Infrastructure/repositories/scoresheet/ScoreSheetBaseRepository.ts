import { eq, desc, asc, sql, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreSheets, scoreColumns, scoreRows, scoreCells, subjects } from "../../db/schema";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { ScoreCell } from "../../../Domain/models/ScoreCell";
import { Subject } from "../../../Domain/models/Subject";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export class ScoreSheetBaseRepository implements IScoreSheetBaseRepository {
  constructor(private readonly db: Db) {}

  async listBySubject(subjectId: number, limit = 50): Promise<Result<ScoreSheet[]>> {
    try {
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
      if (sheetMap.size === 0) return Ok([]);

      const cols = await this.db
        .select()
        .from(scoreColumns)
        .where(inArray(scoreColumns.sheet_id, Array.from(sheetMap.keys())))
        .orderBy(asc(scoreColumns.position));
      for (const c of cols) {
        sheetMap.get(c.sheet_id)?.columns.push(Object.assign(new ScoreColumn(), c));
      }

      return Ok(Array.from(sheetMap.values()));
    } catch {
      return Err("Greška pri učitavanju tabela", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>> {
    try {
      const sheetRows = await this.db.select({ sheet: scoreSheets, subject: subjects })
        .from(scoreSheets).leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreSheets.id, sheetId)).limit(1);
      if (!sheetRows[0]) return Ok(null);

      const [cols, rows, cellsResult] = await Promise.all([
        this.db.select().from(scoreColumns).where(eq(scoreColumns.sheet_id, sheetId)).orderBy(asc(scoreColumns.position)),
        this.db.select().from(scoreRows).where(eq(scoreRows.sheet_id, sheetId)).orderBy(asc(scoreRows.position)),
        this.db.execute(sql`SELECT sc.* FROM score_cells sc INNER JOIN score_rows sr ON sc.row_id = sr.id WHERE sr.sheet_id = ${sheetId}`),
      ]);
      const cells = cellsResult.rows as (typeof scoreCells.$inferSelect)[];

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
      return Ok(sheet);
    } catch {
      return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>> {
    const subjectId = data.subject?.id ?? (data as unknown as { subject_id?: number }).subject_id;
    const assistantId = data.assistant?.id ?? (data as unknown as { assistant_id?: number }).assistant_id;
    if (!subjectId || !assistantId)
      return Err("Predmet i asistent su obavezni", StatusByCode[ErrorCode.VALIDATION]);

    try {
      const [row] = await this.db.insert(scoreSheets).values({
        name: data.name!,
        academicYear: data.academicYear ?? "",
        isActive: data.isActive ?? true,
        subject_id: subjectId,
        assistant_id: assistantId,
      }).returning();
      return Ok(Object.assign(new ScoreSheet(), row));
    } catch {
      return Err("Greška pri kreiranju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSheet(sheetId: number): Promise<Result<void>> {
    try {
      await this.db.delete(scoreSheets).where(eq(scoreSheets.id, sheetId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async renameSheet(sheetId: number, name: string): Promise<Result<void>> {
    try {
      await this.db.update(scoreSheets).set({ name, updatedAt: new Date() }).where(eq(scoreSheets.id, sheetId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri preimenovanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setLocked(sheetId: number, locked: boolean): Promise<Result<void>> {
    try {
      await this.db.update(scoreSheets).set({ isLocked: locked, updatedAt: new Date() }).where(eq(scoreSheets.id, sheetId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri zaključavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
