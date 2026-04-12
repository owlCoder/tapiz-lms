import { Result } from "../../core/Result";
import { ScoreSheet } from "../../entities/ScoreSheet";
import { ScoreColumn } from "../../entities/ScoreColumn";
import { ScoreRow } from "../../entities/ScoreRow";

export interface SubjectWithSheets {
  subject: { id: number; name: string; code: string; absenceThreshold: number };
  sheets: { id: number; name: string; academicYear: string }[];
}

export interface EnrolledStudentRow {
  id: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
}

export interface IScoreSheetRepository {
  listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>>;
  /** Single query — returns subjects + sheet summaries for a student, no N+1 */
  listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>>;
  getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>>;
  createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>>;
  deleteSheet(sheetId: number): Promise<Result<void>>;
  renameSheet(sheetId: number, name: string): Promise<Result<void>>;

  addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>>;
  updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>>;
  reorderColumns(orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(colId: number): Promise<Result<void>>;
  findColumnById(colId: number): Promise<Result<ScoreColumn | null>>;

  addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>>;
  updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>>;
  deleteRow(rowId: number): Promise<Result<void>>;
  findRowById(rowId: number): Promise<Result<ScoreRow | null>>;

  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>>;

  findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>>;
}
