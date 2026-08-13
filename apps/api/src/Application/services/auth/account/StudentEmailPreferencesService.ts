import type { Result } from "../../../../shared/result";
import type { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { StudentEmailPreferencesDto } from "../../../../Domain/services/auth/account/IAssistantAccountService";
import { MessageCode } from "../../../../shared/errorCode";
import { ErrCode, Ok } from "../../../../shared/result";

export class StudentEmailPreferencesService {
  constructor(private readonly studentRepo: IStudentBaseRepository) {}

  async get(studentId: number): Promise<Result<StudentEmailPreferencesDto>> {
    const result = await this.studentRepo.getDigestCadence(studentId);
    if (!result.ok) return result;
    if (result.value === null) return ErrCode(MessageCode.USER_NOT_FOUND);
    return Ok({ digestCadence: result.value });
  }

  update(studentId: number, dto: Partial<StudentEmailPreferencesDto>): Promise<Result<void>> {
    if (dto.digestCadence === undefined) return Promise.resolve(Ok(undefined));
    return this.studentRepo.setDigestCadence(studentId, dto.digestCadence);
  }
}
