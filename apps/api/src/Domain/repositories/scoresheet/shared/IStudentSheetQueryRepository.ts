import { Result } from "@shared/result";
import { SubjectWithSheets } from "@Domain/dto/scoresheet/SubjectWithSheets";

export interface IStudentSheetQueryRepository {
  listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>>;
}