import { Result } from "../../../shared/result";
import { ScoreSheet } from "../../models/ScoreSheet";

export interface IScoreSheetBaseRepository {
  listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>>;
  /** Sheet and subject only, for access and lock checks. No columns, rows or cells. */
  getSheetHeader(sheetId: number): Promise<Result<ScoreSheet | null>>;
  /** `onlyStudentId` limits rows and cells to that student's own row. */
  getSheetFull(sheetId: number, options?: { onlyStudentId?: number }): Promise<Result<ScoreSheet | null>>;
  createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>>;
  deleteSheet(sheetId: number): Promise<Result<void>>;
  renameSheet(sheetId: number, name: string): Promise<Result<void>>;
  setLocked(sheetId: number, locked: boolean): Promise<Result<void>>;
}