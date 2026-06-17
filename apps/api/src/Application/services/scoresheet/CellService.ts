import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import { Err, Result, ErrCode } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { ICellService } from "../../../Domain/services/scoresheet/ICellService";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";

export class CellService implements ICellService {
  constructor(
    private cellRepo: IScoreCellRepository,
    private rowRepo: IScoreRowRepository,
    private accessHelper: IAccessHelper,
    private sheetBaseRepo: IScoreSheetBaseRepository,
  ) {}

  async setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> {
    const rowResult = await this.rowRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return Err("Red nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const row = rowResult.value;
    if (!(await this.accessHelper.checkAccess(assistantId, row.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    const sheetResult = await this.sheetBaseRepo.getSheetFull(row.sheet.id);
    if (sheetResult.ok && sheetResult.value?.isLocked)
      return Err("SHEET_LOCKED", 423);

    const result = await this.cellRepo.upsertCell(rowId, columnId, value);

    // Bust cached sheet view for the student whose row was just updated
    if (result.ok && row.studentId !== null) {
      await invalidate(`sheet:${row.sheet.id}:student:${row.studentId}`);
    }

    return result;
  }
}