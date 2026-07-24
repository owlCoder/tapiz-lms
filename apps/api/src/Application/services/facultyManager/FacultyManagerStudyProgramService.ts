import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, type Result } from "../../../shared/result";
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

  async updateStudyProgram(
    id: number,
    facultyId: number,
    data: { name?: string; shortName?: string; fullName?: string | null; englishName?: string | null },
  ): Promise<Result<StudyProgram>> {
    const repo = requireStudyProgramRepo(this.studyProgramRepo);
    if (!repo.ok) return repo;

    const studyProgram = await repo.value.findById(id);
    if (!studyProgram.ok) return studyProgram;
    if (!studyProgram.value || studyProgram.value.facultyId !== facultyId) {
      return ErrCode(MessageCode.PROGRAM_NOT_FOUND_OR_NOT_IN_FACULTY);
    }

    return repo.value.update(id, data);
  }

  async setStudyProgramActive(id: number, facultyId: number, isActive: boolean): Promise<Result<StudyProgram>> {
    const repo = requireStudyProgramRepo(this.studyProgramRepo);
    if (!repo.ok) return repo;

    const studyProgram = await repo.value.findById(id);
    if (!studyProgram.ok) return studyProgram;
    if (!studyProgram.value || studyProgram.value.facultyId !== facultyId) {
      return ErrCode(MessageCode.PROGRAM_NOT_FOUND_OR_NOT_IN_FACULTY);
    }

    return repo.value.setActive(id, isActive);
  }
}
