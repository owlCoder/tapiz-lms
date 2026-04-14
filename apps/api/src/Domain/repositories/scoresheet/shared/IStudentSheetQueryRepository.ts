import { Result } from "../../../../core/Result";
import { SubjectWithSheets } from "../../../dto/scoresheet/SubjectWithSheets";

export interface IStudentSheetQueryRepository {
  listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>>;
}