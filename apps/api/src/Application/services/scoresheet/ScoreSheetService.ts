import { ScoreChangeDto } from "../../../Domain/dto/scoresheet/ScoreChangeDto";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
import type { ISheetService } from "../../../Domain/services/scoresheet/ISheetService";
import type { ColumnUpdate, IColumnService, NewColumnSpec } from "../../../Domain/services/scoresheet/IColumnService";
import type { IRowService } from "../../../Domain/services/scoresheet/IRowService";
import type { ICellService } from "../../../Domain/services/scoresheet/ICellService";
import type { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import type { IEnrollmentService } from "../../../Domain/services/scoresheet/shared/IEnrollmentService";
import type { ITransferService } from "../../../Domain/services/scoresheet/transfer/ITransferService";
import type { IScoreDistributionService } from "../../../Domain/services/scoresheet/IScoreDistributionService";
import type { Result } from "../../../shared/result";
import type { StudentSheetView, SheetFullView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import type { SubjectWithSheets } from "../../../Domain/dto/scoresheet/SubjectWithSheets";
import type { ScoreTransferColumnMappingDto, ScoreTransferResultDto } from "../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import type { ScoreDistribution } from "../../../Domain/dto/scoresheet/ScoreDistribution";
import type { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import type { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import type { ScoreRow } from "../../../Domain/models/ScoreRow";

export class ScoreSheetService implements IScoreSheetService {
  constructor(
    private readonly sheet: ISheetService,
    private readonly column: IColumnService,
    private readonly row: IRowService,
    private readonly cell: ICellService,
    private readonly studentQuery: IStudentSheetQueryService,
    private readonly enrollment: IEnrollmentService,
    private readonly transfer: ITransferService,
    private readonly distribution: IScoreDistributionService,
  ) {}

  listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>> { return this.studentQuery.listSubjectsWithSheetsForStudent(studentId); }
  getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> { return this.studentQuery.getSheetForStudent(studentId, sheetId); }

  listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> { return this.sheet.listBySubject(assistantId, subjectId); }
  getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> { return this.sheet.getSheet(assistantId, sheetId); }
  createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> { return this.sheet.createSheet(assistantId, subjectId, name, academicYear); }
  deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> { return this.sheet.deleteSheet(assistantId, sheetId); }
  renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> { return this.sheet.renameSheet(assistantId, sheetId, name); }
  lockSheet(assistantId: number, sheetId: number): Promise<Result<void>> { return this.sheet.lockSheet(assistantId, sheetId); }
  unlockSheet(assistantId: number, sheetId: number): Promise<Result<void>> { return this.sheet.unlockSheet(assistantId, sheetId); }

  addColumn(assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null): Promise<Result<ScoreColumn>> { return this.column.addColumn(assistantId, sheetId, name, type, maxPoints, passThreshold, formula); }
  updateColumn(assistantId: number, colId: number, updates: ColumnUpdate): Promise<Result<void>> { return this.column.updateColumn(assistantId, colId, updates); }
  addColumnsBulk(assistantId: number, sheetId: number, cols: NewColumnSpec[]): Promise<Result<ScoreColumn[]>> { return this.column.addColumnsBulk(assistantId, sheetId, cols); }
  setFormulasBulk(assistantId: number, sheetId: number, entries: Array<{ colId: number; formula: string }>): Promise<Result<void>> { return this.column.setFormulasBulk(assistantId, sheetId, entries); }
  copyColumnsFromSheet(assistantId: number, targetSheetId: number, sourceSheetId: number): Promise<Result<{ copied: number; skipped: number }>> { return this.column.copyColumnsFromSheet(assistantId, targetSheetId, sourceSheetId); }
  reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> { return this.column.reorderColumns(assistantId, sheetId, orderedIds); }
  deleteColumn(assistantId: number, colId: number): Promise<Result<void>> { return this.column.deleteColumn(assistantId, colId); }

  addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>> { return this.row.addRow(assistantId, sheetId, studentId, studentName, indexNumber); }
  deleteRow(assistantId: number, rowId: number): Promise<Result<void>> { return this.row.deleteRow(assistantId, rowId); }
  updateRowInfo(assistantId: number, rowId: number, studentName: string | null | undefined, indexNumber: string | null | undefined): Promise<Result<void>> { return this.row.updateRowInfo(assistantId, rowId, studentName, indexNumber); }

  setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> { return this.cell.setCellValue(assistantId, rowId, columnId, value); }
  listChanges(assistantId: number, sheetId: number, rowId?: number): Promise<Result<ScoreChangeDto[]>> { return this.cell.listChanges(assistantId, sheetId, rowId); }

  importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number; updated: number }>> { return this.enrollment.importStudents(assistantId, sheetId); }
  transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: ScoreTransferColumnMappingDto[], studentIds?: number[]): Promise<Result<ScoreTransferResultDto>> { return this.transfer.transferPoints(assistantId, sourceSheetId, targetSheetId, columnMapping, studentIds); }

  getDistribution(assistantId: number, sheetId: number, columnId?: number): Promise<Result<ScoreDistribution>> { return this.distribution.getDistribution(assistantId, sheetId, columnId); }
}
