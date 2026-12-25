import { MessageCode } from "../../../../shared/errorCode";
import { Ok, Result, ErrCode } from "../../../../shared/result";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ITransferService } from "../../../../Domain/services/scoresheet/transfer/ITransferService";
import { IScoreCellRepository } from "../../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreRowRepository } from "../../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { ScoreCellValueDto, ScoreTransferColumnMappingDto, ScoreTransferResultDto } from "../../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";

export class TransferService implements ITransferService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private cellRepo: IScoreCellRepository,
    private rowRepo: IScoreRowRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: ScoreTransferColumnMappingDto[], studentIds?: number[]): Promise<Result<ScoreTransferResultDto>> {
    const [srcResult, tgtResult] = await Promise.all([
      this.sheetBaseRepo.getSheetFull(sourceSheetId),
      this.sheetBaseRepo.getSheetFull(targetSheetId),
    ]);
    if (!srcResult.ok) return srcResult;
    if (!tgtResult.ok) return tgtResult;
    const src = srcResult.value;
    const tgt = tgtResult.value;
    if (!src || !tgt) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, src.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (!(await this.accessHelper.checkAccess(assistantId, tgt.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (tgt.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);

    const sourceColumnIds = new Set(src.columns.map((c) => c.id));
    const targetColumnIds = new Set(tgt.columns.map((c) => c.id));
    if (columnMapping.some((m) => !sourceColumnIds.has(m.sourceColId) || !targetColumnIds.has(m.targetColId)))
      return ErrCode(MessageCode.COLUMN_NOT_FOUND);

    const tgtRowByStudent = new Map(tgt.rows.filter(r => r.studentId).map(r => [r.studentId, r]));
    const selectedStudents = studentIds && studentIds.length > 0 ? new Set(studentIds) : null;

    const cellsToUpsert: ScoreCellValueDto[] = [];
    const rowIdsToUpdate = new Set<number>();

    for (const srcRow of src.rows) {
      if (!srcRow.studentId) continue;
      if (selectedStudents && !selectedStudents.has(srcRow.studentId)) continue;
      const tgtRow = tgtRowByStudent.get(srcRow.studentId);
      if (!tgtRow) continue;
      for (const { sourceColId, targetColId } of columnMapping) {
        const srcCell = srcRow.cells.find(c => c.column?.id === sourceColId);
        if (!srcCell?.value) continue;
        cellsToUpsert.push({ rowId: tgtRow.id, columnId: targetColId, value: srcCell.value });
        rowIdsToUpdate.add(tgtRow.id);
      }
    }

    const upsertResult = await this.cellRepo.upsertCells(cellsToUpsert, { source: "transfer", changedBy: assistantId });
    if (!upsertResult.ok) return upsertResult;

    const markResult = await this.rowRepo.markTransferred(Array.from(rowIdsToUpdate), src.academicYear);
    if (!markResult.ok) return markResult;

    return Ok({ transferred: cellsToUpsert.length });
  }
}
