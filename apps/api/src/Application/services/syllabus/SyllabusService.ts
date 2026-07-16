import type { ISyllabusRepository } from "../../../Domain/repositories/syllabus/ISyllabusRepository";
import type { ISyllabusService } from "../../../Domain/services/syllabus/ISyllabusService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { CreateSyllabusWeekDto, SyllabusWeekDto, UpdateSyllabusWeekDto } from "../../../Domain/dto/syllabus/SyllabusDto";
import type { UserRole } from "../../../Domain/types";
import { ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class SyllabusService implements ISyllabusService {
  constructor(
    private readonly repo: ISyllabusRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  private async assertAssistantAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return { ok: true, value: undefined };
  }

  async listForSubject(userId: number, role: UserRole, subjectId: number): Promise<Result<SyllabusWeekDto[]>> {
    if (role === "student") {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(userId, subjectId);
      if (!enrolled.ok) return enrolled;
      if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    } else if (role === "assistant") {
      const access = await this.assertAssistantAccess(userId, subjectId);
      if (!access.ok) return access;
    }
    return this.repo.listBySubject(subjectId);
  }

  async create(assistantId: number, subjectId: number, dto: CreateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.repo.create(subjectId, dto);
  }

  async update(assistantId: number, id: number, dto: UpdateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    const existing = await this.repo.getById(id);
    if (!existing.ok) return existing;
    const access = await this.assertAssistantAccess(assistantId, existing.value.subjectId);
    if (!access.ok) return access;
    return this.repo.update(id, dto);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const existing = await this.repo.getById(id);
    if (!existing.ok) return existing;
    const access = await this.assertAssistantAccess(assistantId, existing.value.subjectId);
    if (!access.ok) return access;
    return this.repo.delete(id);
  }
}
