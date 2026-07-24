import type { Result } from "../../../shared/result";
import type { StudyProgram } from "../../models/StudyProgram";

export interface IStudyProgramRepository {
  findByFaculty(facultyId: number): Promise<Result<StudyProgram[]>>;
  findActiveByFaculty(facultyId: number): Promise<Result<StudyProgram[]>>;
  findById(id: number): Promise<Result<StudyProgram | null>>;
  create(data: Omit<StudyProgram, "id" | "createdAt">): Promise<Result<StudyProgram>>;
  update(
    id: number,
    data: Partial<Pick<StudyProgram, "name" | "shortName" | "fullName" | "englishName">>,
  ): Promise<Result<StudyProgram>>;
  setActive(id: number, isActive: boolean): Promise<Result<StudyProgram>>;
}
