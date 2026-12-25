import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { remapFormula } from "../../../Domain/utils/remapFormula";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ColumnType, ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { ColumnUpdate, IColumnService, NewColumnSpec } from "../../../Domain/services/scoresheet/IColumnService";
import { invalidatePattern } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";

// Structural changes affect every student's cached view of the sheet. Cold/admin path —
// SCAN-based, acceptable here (rare assistant action), never on a student hot path.
function bustSheetForAllStudents(sheetId: number): void {
  invalidatePattern(cacheKey("sheet", sheetId, "student", "*")).catch(() => {});
}

export class ColumnService implements IColumnService {
  constructor(
    private columnRepo: IScoreColumnRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private accessHelper: IAccessHelper,
    private cellRepo: IScoreCellRepository,
  ) {}

  async addColumn(
    assistantId: number, sheetId: number, name: string, type: string,
    maxPoints: number | null, passThreshold: number | null, formula: string | null,
  ): Promise<Result<ScoreColumn>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const validTypes: ColumnType[] = ["text", "number", "formula"];
    const columnType: ColumnType = validTypes.includes(type as ColumnType) ? (type as ColumnType) : "number";
    const result = await this.columnRepo.addColumn({
      name, type: columnType, maxPoints, passThreshold, formula,
      position: sheet.columns.length,
      sheet,
    });
    if (result.ok) bustSheetForAllStudents(sheetId);
    return result;
  }

  async addColumnsBulk(assistantId: number, sheetId: number, cols: NewColumnSpec[]): Promise<Result<ScoreColumn[]>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const validTypes: ColumnType[] = ["text", "number", "formula"];
    const result = await this.columnRepo.addColumns(sheetId, cols.map((c, i) => ({
      name: c.name,
      type: validTypes.includes(c.type as ColumnType) ? (c.type as ColumnType) : "number",
      formula: null,
      position: sheet.columns.length + i,
      maxPoints: c.maxPoints,
      passThreshold: c.passThreshold,
      isHidden: c.isHidden,
    })));
    if (result.ok) bustSheetForAllStudents(sheetId);
    return result;
  }

  async setFormulasBulk(assistantId: number, sheetId: number, entries: Array<{ colId: number; formula: string }>): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    // Only touch columns that actually belong to this sheet — stray ids are dropped.
    const sheetColIds = new Set(sheet.columns.map((c) => c.id));
    const result = await this.columnRepo.setFormulas(entries.filter((e) => sheetColIds.has(e.colId)));
    if (result.ok) bustSheetForAllStudents(sheetId);
    return result;
  }

  async copyColumnsFromSheet(assistantId: number, targetSheetId: number, sourceSheetId: number): Promise<Result<{ copied: number; skipped: number }>> {
    if (targetSheetId === sourceSheetId) return ErrCode(MessageCode.SHEET_NOT_FOUND);

    const targetResult = await this.sheetBaseRepo.getSheetFull(targetSheetId);
    if (!targetResult.ok) return targetResult;
    const target = targetResult.value;
    if (!target) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, target.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (target.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);

    const sourceResult = await this.sheetBaseRepo.getSheetFull(sourceSheetId);
    if (!sourceResult.ok) return sourceResult;
    const source = sourceResult.value;
    if (!source) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, source.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);

    // Dedupe by normalized name: a source column whose name already exists in the target is
    // skipped, but still enters the formula id-map (pointing at the target's same-named
    // column) so copied formulas that reference it keep working.
    const normalize = (name: string) => name.trim().toLowerCase();
    const targetColByName = new Map(target.columns.map((c) => [normalize(c.name), c]));

    const idMap = new Map<number, number>();
    const toCopy: typeof source.columns = [];
    let skipped = 0;
    for (const col of [...source.columns].sort((a, b) => a.position - b.position)) {
      const existing = targetColByName.get(normalize(col.name));
      if (existing) {
        idMap.set(col.id, existing.id);
        skipped++;
      } else {
        toCopy.push(col);
      }
    }
    if (toCopy.length === 0) return Ok({ copied: 0, skipped });

    const created = await this.columnRepo.addColumns(targetSheetId, toCopy.map((col, i) => ({
      name: col.name, type: col.type, formula: null,
      position: target.columns.length + i,
      maxPoints: col.maxPoints, passThreshold: col.passThreshold, isHidden: col.isHidden,
    })));
    if (!created.ok) return created;
    toCopy.forEach((col, i) => idMap.set(col.id, created.value[i].id));

    const formulaEntries = toCopy
      .map((col, i) => (col.type === "formula" && col.formula
        ? { colId: created.value[i].id, formula: remapFormula(col.formula, idMap) }
        : null))
      .filter((e): e is { colId: number; formula: string } => e !== null);
    if (formulaEntries.length > 0) {
      const formulaResult = await this.columnRepo.setFormulas(formulaEntries);
      if (!formulaResult.ok) return formulaResult;
    }

    bustSheetForAllStudents(targetSheetId);
    return Ok({ copied: created.value.length, skipped });
  }

  async updateColumn(
    assistantId: number, colId: number,
    updates: ColumnUpdate,
  ): Promise<Result<void>> {
    const colResult = await this.columnRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return ErrCode(MessageCode.COLUMN_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, colResult.value.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (colResult.value.sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const result = await this.columnRepo.updateColumn(colId, updates);
    if (result.ok) bustSheetForAllStudents(colResult.value.sheet.id);
    return result;
  }

  async reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheetResult.value.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    // `reorderColumns` filters only by `inArray(id, orderedIds)` with no sheet predicate, so an id
    // from someone else's sheet would have its position rewritten. Authorization covers this sheet,
    // not arbitrary ids in the body — drop the strays, same as `setFormulasBulk` does.
    const sheetColumnIds = new Set(sheetResult.value.columns.map((column) => column.id));
    return this.columnRepo.reorderColumns(orderedIds.filter((id) => sheetColumnIds.has(id)));
  }

  async deleteColumn(assistantId: number, colId: number): Promise<Result<void>> {
    const colResult = await this.columnRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return ErrCode(MessageCode.COLUMN_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, colResult.value.sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (colResult.value.sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const points = await this.cellRepo.hasValues({ columnId: colId });
    if (!points.ok) return points;
    if (points.value) return ErrCode(MessageCode.POINTS_RETAINED);
    const result = await this.columnRepo.deleteColumn(colId);
    if (result.ok) bustSheetForAllStudents(colResult.value.sheet.id);
    return result;
  }
}