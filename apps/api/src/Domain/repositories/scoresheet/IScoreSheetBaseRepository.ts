import { Result } from "../../../shared/result";
import { ScoreSheet } from "../../models/ScoreSheet";

export interface IScoreSheetBaseRepository {
  listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>>;
  getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>>;
  createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>>;
  deleteSheet(sheetId: number): Promise<Result<void>>;
  renameSheet(sheetId: number, name: string): Promise<Result<void>>;
  setLocked(sheetId: number, locked: boolean): Promise<Result<void>>;
}