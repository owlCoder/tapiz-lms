import { Result } from "../../../shared/result";
import { ScoreRow } from "../../models/ScoreRow";

export interface IScoreRowRepository {
  addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>>;
  /** Inserts student-linked rows with one statement and returns those students' rows. */
  addRows(rows: (Partial<ScoreRow> & { studentId: number })[]): Promise<Result<ScoreRow[]>>;
  updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>>;
  deleteRow(rowId: number): Promise<Result<void>>;
  findRowById(rowId: number): Promise<Result<ScoreRow | null>>;
  findRowByStudentAndSheet(studentId: number, sheetId: number): Promise<Result<ScoreRow | null>>;
  markTransferred(rowIds: number[], academicYear: string): Promise<Result<void>>;
}