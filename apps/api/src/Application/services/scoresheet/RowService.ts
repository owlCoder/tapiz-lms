import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IRowService } from "../../../Domain/services/scoresheet/IRowService";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";

export class RowService implements IRowService {
  constructor(
    private rowRepo: IScoreRowRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private accessHelper: IAccessHelper,
    private cellRepo: IScoreCellRepository,
  ) {}

  async addRow(
    assistantId: number, sheetId: number,
    studentId: number | null, studentName: string | null, indexNumber: string | null,
  ): Promise<Result<ScoreRow>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    // Two rows for one student split their points, and quiz sync or import would fill only one.
    if (studentId !== null && sheet.rows.some((row) => row.studentId === studentId))
      return ErrCode(MessageCode.SCORE_ROW_EXISTS);
    const result = await this.rowRepo.addRow({
      sheet, studentId, studentName, indexNumber,
      position: sheet.rows.length,
    });
    // A row belongs to one student — bust just that student's cached sheet view so the new
    // row shows up before the TTL lapses.
    if (result.ok && studentId !== null)
      invalidate(cacheKey("sheet", sheetId, "student", studentId)).catch(() => {});
    return result;
  }

  async deleteRow(assistantId: number, rowId: number): Promise<Result<void>> {
    const rowResult = await this.rowRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return ErrCode(MessageCode.ROW_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, rowResult.value.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (rowResult.value.sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const { sheet, studentId } = rowResult.value;
    const points = await this.cellRepo.hasValues({ rowId });
    if (!points.ok) return points;
    if (points.value) return ErrCode(MessageCode.POINTS_RETAINED);
    const result = await this.rowRepo.deleteRow(rowId);
    if (result.ok && studentId !== null)
      invalidate(cacheKey("sheet", sheet.id, "student", studentId)).catch(() => {});
    return result;
  }

  async updateRowInfo(
    assistantId: number, rowId: number,
    studentName: string | null | undefined, indexNumber: string | null | undefined,
  ): Promise<Result<void>> {
    const rowResult = await this.rowRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return ErrCode(MessageCode.ROW_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, rowResult.value.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (rowResult.value.sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const patch: Partial<ScoreRow> = {};
    if (studentName !== undefined) patch.studentName = studentName;
    if (indexNumber !== undefined) patch.indexNumber = indexNumber;
    return this.rowRepo.updateRow(rowId, patch);
  }

  // used internally by transferPoints
  async updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    return this.rowRepo.updateRow(rowId, data);
  }

  async findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    return this.rowRepo.findRowById(rowId);
  }
}