import { Result } from "../../../shared/result";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { SheetFullView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";

export interface StudentProgressEntry {
  academicYear: string;
  sheetId: number;
  sheetName: string;
  totalPoints: number;
  maxPoints: number;
}

export interface ISheetService {
  listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>>;
  getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>>;
  createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>>;
  deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>>;
  renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>>;
  restoreSnapshot(assistantId: number, sheetId: number, snapshot: SheetFullView): Promise<Result<void>>;
  lockSheet(assistantId: number, sheetId: number): Promise<Result<void>>;
  unlockSheet(assistantId: number, sheetId: number): Promise<Result<void>>;
  getStudentProgress(assistantId: number, subjectId: number, studentId: number): Promise<Result<StudentProgressEntry[]>>;
}