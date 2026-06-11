import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Err, type Result } from "../../../shared/result";
import { requireStudyProgramRepo } from "./facultyManagerShared";

export class FacultyManagerStudyProgramService {
  constructor(private readonly studyProgramRepo?: IStudyProgramRepository) {}

  async getStudyPrograms(facultyId: number): Promise<Result<StudyProgram[]>> {
    const repo = requireStudyProgramRepo(this.studyProgramRepo);
    if (!repo.ok) return repo;
    return repo.value.findByFaculty(facultyId);
  }

  async createStudyProgram(
    facultyId: number,
    name: string,
    shortName: string,
    fullName?: string,
    englishName?: string,
  ): Promise<Result<StudyProgram>> {
    const repo = requireStudyProgramRepo(this.studyProgramRepo);
    if (!repo.ok) return repo;

    return repo.value.create({
      facultyId,
      name,
      shortName,
      fullName: fullName ?? null,
      englishName: englishName ?? null,
      isActive: true,
    });
  }

  async setStudyProgramActive(id: number, facultyId: number, isActive: boolean): Promise<Result<StudyProgram>> {
    const repo = requireStudyProgramRepo(this.studyProgramRepo);
    if (!repo.ok) return repo;

    const studyProgram = await repo.value.findById(id);
    if (!studyProgram.ok) return studyProgram;
    if (!studyProgram.value || studyProgram.value.facultyId !== facultyId) {
      return Err("Smer nije pronađen ili ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    return repo.value.setActive(id, isActive);
  }
}
