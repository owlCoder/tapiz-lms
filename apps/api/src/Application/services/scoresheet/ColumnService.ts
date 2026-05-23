import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { Err, Result } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ColumnType, ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IColumnService } from "../../../Domain/services/scoresheet/IColumnService";

export class ColumnService implements IColumnService {
  constructor(
    private columnRepo: IScoreColumnRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async addColumn(
    assistantId: number, sheetId: number, name: string, type: string,
    maxPoints: number | null, formula: string | null,
  ): Promise<Result<ScoreColumn>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (sheet.isLocked) return Err("SHEET_LOCKED", 423);
    const validTypes: ColumnType[] = ["text", "number", "formula"];
    const columnType: ColumnType = validTypes.includes(type as ColumnType) ? (type as ColumnType) : "number";
    return this.columnRepo.addColumn({
      name, type: columnType, maxPoints, formula,
      position: sheet.columns.length,
      sheet,
    });
  }

  async updateColumn(
    assistantId: number, colId: number,
    updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>,
  ): Promise<Result<void>> {
    const colResult = await this.columnRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, colResult.value.sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const sheetResult = await this.sheetBaseRepo.getSheetFull(colResult.value.sheet.id);
    if (sheetResult.ok && sheetResult.value?.isLocked) return Err("SHEET_LOCKED", 423);
    return this.columnRepo.updateColumn(colId, updates);
  }

  async reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (sheetResult.value.isLocked) return Err("SHEET_LOCKED", 423);
    return this.columnRepo.reorderColumns(orderedIds);
  }

  async deleteColumn(assistantId: number, colId: number): Promise<Result<void>> {
    const colResult = await this.columnRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, colResult.value.sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const sheetResult = await this.sheetBaseRepo.getSheetFull(colResult.value.sheet.id);
    if (sheetResult.ok && sheetResult.value?.isLocked) return Err("SHEET_LOCKED", 423);
    return this.columnRepo.deleteColumn(colId);
  }
}