import { Result } from "../../shared/result";
import { StudentSheetView, SheetFullView } from "../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../Domain/dto/scoresheet/SubjectWithSheets";
import { ScoreColumn } from "../../Domain/models/ScoreColumn";
import { ScoreRow } from "../../Domain/models/ScoreRow";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import { IScoreSheetService } from "../../Domain/services/facades/IScoreSheetService";
import { ICellService } from "../../Domain/services/scoresheet/ICellService";
import { IColumnService } from "../../Domain/services/scoresheet/IColumnService";
import { IRowService } from "../../Domain/services/scoresheet/IRowService";
import { ISheetService } from "../../Domain/services/scoresheet/ISheetService";
import { IStudentSheetQueryService } from "../../Domain/services/scoresheet/IStudentSheetQueryService";
import { IEnrollmentService } from "../../Domain/services/scoresheet/shared/IEnrollmentService";
import { ITransferService } from "../../Domain/services/scoresheet/transfer/ITransferService";


export class ScoreSheetServiceFacade implements IScoreSheetService {
  constructor(
    private readonly sheetService: ISheetService,
    private readonly columnService: IColumnService,
    private readonly rowService: IRowService,
    private readonly cellService: ICellService,
    private readonly studentQueryService: IStudentSheetQueryService,
    private readonly enrollmentService: IEnrollmentService,
    private readonly transferService: ITransferService,
  ) {}

  // Student queries
  async listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    return this.studentQueryService.listSubjectsWithSheetsForStudent(studentId);
  }

  async getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> {
    return this.studentQueryService.getSheetForStudent(studentId, sheetId);
  }

  // Sheet CRUD
  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    return this.sheetService.listBySubject(assistantId, subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> {
    return this.sheetService.getSheet(assistantId, sheetId);
  }

  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    return this.sheetService.createSheet(assistantId, subjectId, name, academicYear);
  }

  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    return this.sheetService.deleteSheet(assistantId, sheetId);
  }

  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    return this.sheetService.renameSheet(assistantId, sheetId, name);
  }

  // Column operations
  async addColumn(
    assistantId: number, sheetId: number, name: string, type: string,
    maxPoints: number | null, formula: string | null,
  ): Promise<Result<ScoreColumn>> {
    return this.columnService.addColumn(assistantId, sheetId, name, type, maxPoints, formula);
  }

  async updateColumn(
    assistantId: number, colId: number,
    updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>,
  ): Promise<Result<void>> {
    return this.columnService.updateColumn(assistantId, colId, updates);
  }

  async reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> {
    return this.columnService.reorderColumns(assistantId, sheetId, orderedIds);
  }

  async deleteColumn(assistantId: number, colId: number): Promise<Result<void>> {
    return this.columnService.deleteColumn(assistantId, colId);
  }

  // Row operations
  async addRow(
    assistantId: number, sheetId: number,
    studentId: number | null, studentName: string | null, indexNumber: string | null,
  ): Promise<Result<ScoreRow>> {
    return this.rowService.addRow(assistantId, sheetId, studentId, studentName, indexNumber);
  }

  async deleteRow(assistantId: number, rowId: number): Promise<Result<void>> {
    return this.rowService.deleteRow(assistantId, rowId);
  }

  // Cell operations
  async setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> {
    return this.cellService.setCellValue(assistantId, rowId, columnId, value);
  }

  // Import & Transfer
  async importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>> {
    return this.enrollmentService.importStudents(assistantId, sheetId);
  }

  async transferPoints(
    assistantId: number, sourceSheetId: number, targetSheetId: number,
    columnMapping: { sourceColId: number; targetColId: number }[],
  ): Promise<Result<{ transferred: number }>> {
    return this.transferService.transferPoints(assistantId, sourceSheetId, targetSheetId, columnMapping);
  }

  async restoreSnapshot(
    assistantId: number,
    sheetId: number,
    snapshot: SheetFullView,
  ): Promise<Result<void>> {
    return this.sheetService.restoreSnapshot(assistantId, sheetId, snapshot);
  }
}