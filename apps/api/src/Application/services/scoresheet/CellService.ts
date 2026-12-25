import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { ICellService } from "../../../Domain/services/scoresheet/ICellService";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { ScoreChangeDto } from "../../../Domain/dto/scoresheet/ScoreChangeDto";
import { invalidate } from "../../../Infrastructure/cache/cacheHelper";

const CHANGE_LIMIT = 200;

export class CellService implements ICellService {
  constructor(
    private cellRepo: IScoreCellRepository,
    private rowRepo: IScoreRowRepository,
    private columnRepo: IScoreColumnRepository,
    private accessHelper: IAccessHelper,
    private sheetBaseRepo: IScoreSheetBaseRepository,
  ) {}

  /** Who changed which point, when. Same access rule as the sheet; a locked sheet can still be read. */
  async listChanges(assistantId: number, sheetId: number, rowId?: number): Promise<Result<ScoreChangeDto[]>> {
    const sheet = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheet.ok) return sheet;
    if (!sheet.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.cellRepo.listChanges(sheetId, rowId, CHANGE_LIMIT);
  }

  async setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> {
    const rowResult = await this.rowRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return ErrCode(MessageCode.ROW_NOT_FOUND);
    const row = rowResult.value;
    if (!(await this.accessHelper.checkAccess(assistantId, row.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    // `findRowById` already joins the sheet. Never load the whole sheet here: this runs once per
    // typed grade.
    if (row.sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);

    // The column id comes from the client. A cell pointing into another sheet would write outside
    // what was just authorized.
    const column = await this.columnRepo.findColumnById(columnId);
    if (!column.ok) return column;
    if (!column.value || column.value.sheet?.id !== row.sheet.id) return ErrCode(MessageCode.COLUMN_NOT_FOUND);

    const result = await this.cellRepo.upsertCell(rowId, columnId, value, { source: "manual", changedBy: assistantId });

    // Bust cached sheet view for the student whose row was just updated
    if (result.ok && row.studentId !== null) {
      await invalidate(`sheet:${row.sheet.id}:student:${row.studentId}`);
    }

    return result;
  }
}
