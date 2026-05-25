import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { Err, Result } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IRowService } from "../../../Domain/services/scoresheet/IRowService";

export class RowService implements IRowService {
  constructor(
    private rowRepo: IScoreRowRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async addRow(
    assistantId: number, sheetId: number,
    studentId: number | null, studentName: string | null, indexNumber: string | null,
  ): Promise<Result<ScoreRow>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (sheet.isLocked) return Err("SHEET_LOCKED", 423);
    return this.rowRepo.addRow({
      sheet, studentId, studentName, indexNumber,
      position: sheet.rows.length,
    });
  }

  async deleteRow(assistantId: number, rowId: number): Promise<Result<void>> {
    const rowResult = await this.rowRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return Err("Red nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, rowResult.value.sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const sheetResult = await this.sheetBaseRepo.getSheetFull(rowResult.value.sheet.id);
    if (sheetResult.ok && sheetResult.value?.isLocked) return Err("SHEET_LOCKED", 423);
    return this.rowRepo.deleteRow(rowId);
  }

  // used internally by transferPoints
  async updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    return this.rowRepo.updateRow(rowId, data);
  }

  async findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    return this.rowRepo.findRowById(rowId);
  }
}