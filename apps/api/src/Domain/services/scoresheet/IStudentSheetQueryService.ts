import { Result } from "../../../shared/result";
import { SubjectWithSheets } from "../../dto/scoresheet/SubjectWithSheets";
import { StudentSheetView } from "../../dto/scoresheet/ScoreSheetViewDto";

export interface IStudentSheetQueryService {
  listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>>;
  getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>>;
  invalidateSheetCache(studentId: number, sheetId: number): Promise<void>;
}