import { Result } from "../../../../shared/result";
import { SubjectWithSheets } from "../../../dto/scoresheet/SubjectWithSheets";

export interface IStudentSheetQueryRepository {
  listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>>;
}