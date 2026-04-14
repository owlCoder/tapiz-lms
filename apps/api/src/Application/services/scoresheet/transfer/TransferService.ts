import { StatusByCode, ErrorCode } from "../../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../../core/Result";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ITransferService } from "../../../../Domain/services/scoresheet/transfer/ITransferService";
import { IScoreCellRepository } from "../../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreRowRepository } from "../../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";

export class TransferService implements ITransferService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private cellRepo: IScoreCellRepository,
    private rowRepo: IScoreRowRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: { sourceColId: number; targetColId: number }[]): Promise<Result<{ transferred: number }>> {
    const srcResult = await this.sheetBaseRepo.getSheetFull(sourceSheetId);
    const tgtResult = await this.sheetBaseRepo.getSheetFull(targetSheetId);
    if (!srcResult.ok) return srcResult;
    if (!tgtResult.ok) return tgtResult;
    const src = srcResult.value;
    const tgt = tgtResult.value;
    if (!src || !tgt) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, src.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!(await this.accessHelper.checkAccess(assistantId, tgt.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    let transferred = 0;
    for (const srcRow of src.rows) {
      if (!srcRow.studentId) continue;
      const tgtRow = tgt.rows.find(r => r.studentId === srcRow.studentId);
      if (!tgtRow) continue;
      for (const { sourceColId, targetColId } of columnMapping) {
        const srcCell = srcRow.cells.find(c => c.column.id === sourceColId);
        if (!srcCell?.value) continue;
        await this.cellRepo.upsertCell(tgtRow.id, targetColId, srcCell.value);
        transferred++;
      }
      await this.rowRepo.updateRow(tgtRow.id, { transferredFromYear: src.academicYear });
    }
    return Ok({ transferred });
  }
}