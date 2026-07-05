import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import { Err, Ok, Result, ErrCode } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { SheetFullView, SheetRowView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { ISheetService } from "../../../Domain/services/scoresheet/ISheetService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { FormulaHelper } from "../../../Domain/utils/formulaHelper";
import { mapWithConcurrency } from "../../../shared/mapWithConcurrency";

export class SheetService implements ISheetService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private subjectRepo: ISubjectBaseRepository,
    private assistantRepo: IAssistantRepository,
    private accessHelper: IAccessHelper,
    private cellRepo: IScoreCellRepository,
    private columnRepo: IScoreColumnRepository,
    private rowRepo: IScoreRowRepository,
  ) {}

  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.listBySubject(subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);

    sheet.columns.sort((a, b) => a.position - b.position);
    sheet.rows.sort((a, b) => a.position - b.position);

    const rows: SheetRowView[] = sheet.rows.map(row => ({
      id: row.id, position: row.position, studentId: row.studentId,
      studentName: row.studentName, indexNumber: row.indexNumber,
      transferredFromYear: row.transferredFromYear,
      computedCells: FormulaHelper.buildComputedCells(row.cells, sheet.columns),
    }));

    return Ok({
      id: sheet.id, name: sheet.name, academicYear: sheet.academicYear, isLocked: sheet.isLocked ?? false,
      subject: { id: sheet.subject.id, name: sheet.subject.name, code: sheet.subject.code },
      columns: sheet.columns.map(c => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, passThreshold: c.passThreshold,
        position: c.position, formula: c.formula, isHidden: c.isHidden,
      })),
      rows,
    });
  }

  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    const [subjectResult, assistantResult] = await Promise.all([
      this.subjectRepo.findById(subjectId),
      this.assistantRepo.findById(assistantId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (!assistantResult.ok) return assistantResult;
    const saveResult = await this.sheetBaseRepo.createSheet({
      name, academicYear,
      subject: subjectResult.value,
      assistant: assistantResult.value,
      isActive: true,
    });
    if (!saveResult.ok) return saveResult;
    const fullResult = await this.sheetBaseRepo.getSheetFull(saveResult.value.id);
    if (!fullResult.ok) return fullResult;
    if (!fullResult.value) return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    return Ok(fullResult.value);
  }

  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.deleteSheet(sheetId);
  }

  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.renameSheet(sheetId, name);
  }

  async restoreSnapshot(assistantId: number, sheetId: number, snapshot: SheetFullView): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);

    // ── 1. Columns: delete columns not in snapshot, add columns missing from live ──
    const liveColIds  = new Set(sheet.columns.map(c => c.id));
    const snapColIds  = new Set(snapshot.columns.map(c => c.id));

    // Delete live columns absent from snapshot
    const colDeleteResults = await mapWithConcurrency(
      sheet.columns.filter(c => !snapColIds.has(c.id)), 5, c => this.columnRepo.deleteColumn(c.id),
    );
    const failedColDelete = colDeleteResults.find(r => !r.ok);
    if (failedColDelete && !failedColDelete.ok) return failedColDelete;

    // Add snapshot columns absent from live sheet (re-create with original id is not
    // possible via ORM insert; create new and build a remapping table)
    const colIdRemap = new Map<number, number>(); // snapColId → live colId

    const existingCols = snapshot.columns.filter(c => liveColIds.has(c.id));
    const newCols = snapshot.columns.filter(c => !liveColIds.has(c.id));

    // Existing columns: update in parallel (bounded)
    const updateResults = await mapWithConcurrency(existingCols, 5, c => this.columnRepo.updateColumn(c.id, {
      name: c.name, type: c.type, maxPoints: c.maxPoints, passThreshold: c.passThreshold,
      formula: c.formula, position: c.position, isHidden: c.isHidden,
    }));
    const failedUpdate = updateResults.find(r => !r.ok);
    if (failedUpdate && !failedUpdate.ok) return failedUpdate;
    for (const c of existingCols) colIdRemap.set(c.id, c.id);

    // New columns: create in parallel (bounded)
    const createResults = await mapWithConcurrency(newCols, 5, c => this.columnRepo.addColumn({
      name: c.name, type: c.type, maxPoints: c.maxPoints, passThreshold: c.passThreshold,
      formula: c.formula, position: c.position, isHidden: c.isHidden, sheet: { id: sheetId } as ScoreSheet,
    }));
    for (let i = 0; i < newCols.length; i++) {
      const r = createResults[i];
      if (!r.ok) return r;
      colIdRemap.set(newCols[i].id, r.value.id);
    }

    // ── 2. Rows: delete rows not in snapshot, add rows missing from live ──
    const snapRowKey  = (r: SheetRowView) => r.studentId != null ? `s:${r.studentId}` : `i:${r.id}`;
    const liveRowKey  = (r: ScoreRow)     => r.studentId != null ? `s:${r.studentId}` : `i:${r.id}`;

    const snapRowByKey = new Map(snapshot.rows.map(r => [snapRowKey(r), r]));
    const liveRowByKey = new Map(sheet.rows.map(r => [liveRowKey(r), r]));

    // Delete live rows absent from snapshot
    const rowDeleteResults = await mapWithConcurrency(
      sheet.rows.filter(r => !snapRowByKey.has(liveRowKey(r))), 5, r => this.rowRepo.deleteRow(r.id),
    );
    const failedRowDelete = rowDeleteResults.find(r => !r.ok);
    if (failedRowDelete && !failedRowDelete.ok) return failedRowDelete;

    // For rows present in snapshot: upsert cells; for missing rows: re-create
    const cellsToUpsert: { rowId: number; columnId: number; value: string }[] = [];

    // Create all missing rows in parallel, then build a key→id map
    const missingSnapRows = snapshot.rows.filter(r => !liveRowByKey.has(snapRowKey(r)));
    const createdRowResults = await mapWithConcurrency(missingSnapRows, 5, snapRow => this.rowRepo.addRow({
      studentId:   snapRow.studentId,
      studentName: snapRow.studentName,
      indexNumber: snapRow.indexNumber,
      position:    snapRow.position,
      sheet:       { id: sheetId } as ScoreSheet,
    }));
    const newRowIdByKey = new Map<string, number>();
    for (let i = 0; i < missingSnapRows.length; i++) {
      const r = createdRowResults[i];
      if (!r.ok) return r;
      newRowIdByKey.set(snapRowKey(missingSnapRows[i]), r.value.id);
    }

    for (const snapRow of snapshot.rows) {
      const key       = snapRowKey(snapRow);
      const liveRow   = liveRowByKey.get(key);
      const targetRowId = liveRow ? liveRow.id : newRowIdByKey.get(key);
      if (targetRowId == null) continue;

      for (const [snapColIdStr, value] of Object.entries(snapRow.computedCells ?? {})) {
        const snapColId = Number(snapColIdStr);
        const liveColId = colIdRemap.get(snapColId);
        if (liveColId == null) continue;
        cellsToUpsert.push({ rowId: targetRowId, columnId: liveColId, value: value ?? "" });
      }
    }

    const cellResult = await this.cellRepo.upsertCells(cellsToUpsert);
    if (!cellResult.ok) return cellResult;

    return Ok(undefined);
  }

  async lockSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.setLocked(sheetId, true);
  }

  async unlockSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.setLocked(sheetId, false);
  }

}