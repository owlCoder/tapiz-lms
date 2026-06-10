import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Err, Ok, Result } from "../../../../shared/result";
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
    if (!src || !tgt) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, src.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!(await this.accessHelper.checkAccess(assistantId, tgt.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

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
        const srcCell = srcRow.cells.find(c => c.column.id === sourceColId);
        if (!srcCell?.value) continue;
        cellsToUpsert.push({ rowId: tgtRow.id, columnId: targetColId, value: srcCell.value });
      }
      if (cellsToUpsert.some(c => c.rowId === tgtRow.id)) {
        rowIdsToUpdate.add(tgtRow.id);
      }
    }

    const upsertResult = await this.cellRepo.upsertCells(cellsToUpsert);
    if (!upsertResult.ok) return upsertResult;

    await Promise.all(
      Array.from(rowIdsToUpdate).map(id =>
        this.rowRepo.updateRow(id, { transferredFromYear: src.academicYear }),
      ),
    );

    return Ok({ transferred: cellsToUpsert.length });
  }
}
