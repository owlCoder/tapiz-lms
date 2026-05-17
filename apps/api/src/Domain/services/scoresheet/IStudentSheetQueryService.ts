import { Result } from "../../../shared/result";
import { SubjectWithSheets } from "../../../Domain/dto/scoresheet/SubjectWithSheets";
import { StudentSheetView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";

export interface IStudentSheetQueryService {
  listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>>;
  getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>>;
  invalidateSheetCache(studentId: number, sheetId: number): Promise<void>;
}