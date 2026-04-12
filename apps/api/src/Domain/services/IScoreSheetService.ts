import type { Result } from "../../core/Result";
import type { ScoreSheet } from "../../Domain/models/ScoreSheet";
import type { ScoreColumn } from "../../Domain/models/ScoreColumn";
import type { ScoreRow } from "../../Domain/models/ScoreRow";
import type { SubjectWithSheets } from "../repositories/IScoreSheetRepository";
import type { SheetFullView, StudentSheetView } from "../dto/scoresheet/ScoreSheetViewDto";

export interface IScoreSheetService {
  listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>>;
  getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>>;
  listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>>;
  getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>>;
  createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>>;
  deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>>;
  renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>>;
  addColumn(assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, formula: string | null): Promise<Result<ScoreColumn>>;
  updateColumn(assistantId: number, colId: number, updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>): Promise<Result<void>>;
  reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(assistantId: number, colId: number): Promise<Result<void>>;
  addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>>;
  deleteRow(assistantId: number, rowId: number): Promise<Result<void>>;
  setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>>;
  importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>>;
  transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: { sourceColId: number; targetColId: number }[]): Promise<Result<{ transferred: number }>>;
}
