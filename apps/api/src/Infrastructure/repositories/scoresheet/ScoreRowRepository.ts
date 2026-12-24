import { eq, and, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { scoreRows, scoreSheets, subjects } from "../../db/schema";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { Subject } from "../../../Domain/models/Subject";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { hasUpdateValues, insertAndReturn } from "../shared/mysqlWrites";

export class ScoreRowRepository implements IScoreRowRepository {
  constructor(private readonly db: Db) {}

  async addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>> {
    const sheetId = data.sheet?.id ?? (data as unknown as { sheet_id?: number }).sheet_id;
    if (!sheetId) return ErrCode(MessageCode.SHEET_ID_REQUIRED);

    try {
      const row = await insertAndReturn(this.db, scoreRows, {
        position: data.position ?? 0,
        studentId: data.studentId ?? null,
        studentName: data.studentName ?? null,
        indexNumber: data.indexNumber ?? null,
        transferredFromYear: data.transferredFromYear ?? null,
        sheet_id: sheetId,
      });
      return Ok(Object.assign(new ScoreRow(), row));
    } catch (e) {
      getAppLogger().error("[ScoreRowRepository.addRow]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async addRows(rows: Partial<ScoreRow>[]): Promise<Result<ScoreRow[]>> {
    if (rows.length === 0) return Ok([]);
    const values = rows.map((data) => ({
      position: data.position ?? 0,
      studentId: data.studentId ?? null,
      studentName: data.studentName ?? null,
      indexNumber: data.indexNumber ?? null,
      transferredFromYear: data.transferredFromYear ?? null,
      sheet_id: data.sheet?.id ?? (data as unknown as { sheet_id?: number }).sheet_id ?? 0,
    }));
    try {
      // Capture each generated id directly inside one transaction. MySQL doesn't provide a row
      // per bulk value, and insertId + offset can mis-map rows after gaps/triggers.
      const inserted = await this.db.transaction(async (tx) => {
        const rows: Array<typeof scoreRows.$inferSelect> = [];
        for (const value of values) {
          const ids = await tx.insert(scoreRows).values(value).$returningId();
          const [row] = await tx.select().from(scoreRows).where(eq(scoreRows.id, ids[0]!.id)).limit(1);
          if (!row) throw new Error("Inserted score row could not be read back");
          rows.push(row);
        }
        return rows;
      });
      return Ok(inserted.map((r) => Object.assign(new ScoreRow(), r)));
    } catch (e) {
      getAppLogger().error("[ScoreRowRepository.addRows]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    return repoTry("ScoreRowRepository.updateRow", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(data)) await this.db.update(scoreRows).set(data as Partial<typeof scoreRows.$inferInsert>).where(eq(scoreRows.id, rowId));
      return;
    });
  }

  markTransferred(rowIds: number[], academicYear: string): Promise<Result<void>> {
    return repoTry("ScoreRowRepository.markTransferred", MessageCode.INTERNAL_ERROR, async () => {
      if (rowIds.length > 0) await this.db.update(scoreRows).set({ transferredFromYear: academicYear }).where(inArray(scoreRows.id, rowIds));
      return;
    });
  }

  deleteRow(rowId: number): Promise<Result<void>> {
    return repoTry("ScoreRowRepository.deleteRow", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(scoreRows).where(eq(scoreRows.id, rowId));
      return;
    });
  }

  findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    return repoTry("ScoreRowRepository.findRowById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ row: scoreRows, sheet: scoreSheets, subject: subjects })
        .from(scoreRows)
        .leftJoin(scoreSheets, eq(scoreRows.sheet_id, scoreSheets.id))
        .leftJoin(subjects, eq(scoreSheets.subject_id, subjects.id))
        .where(eq(scoreRows.id, rowId)).limit(1);
      if (!rows[0]) return null;
      const row = Object.assign(new ScoreRow(), rows[0].row);
      if (rows[0].sheet) {
        row.sheet = Object.assign(new ScoreSheet(), rows[0].sheet);
        if (rows[0].subject) row.sheet.subject = Object.assign(new Subject(), rows[0].subject);
      }
      return row;
    });
  }

  findRowByStudentAndSheet(studentId: number, sheetId: number): Promise<Result<ScoreRow | null>> {
    return repoTry("ScoreRowRepository.findRowByStudentAndSheet", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ row: scoreRows })
        .from(scoreRows)
        .where(and(eq(scoreRows.studentId, studentId), eq(scoreRows.sheet_id, sheetId)))
        .limit(1);
      if (!rows[0]) return null;
      return Object.assign(new ScoreRow(), rows[0].row);
    });
  }
}
