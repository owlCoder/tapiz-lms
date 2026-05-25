import { ISubjectAssistantService } from "../../../Domain/services/subject/ISubjectAssistantService";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";

export class SubjectAssistantService implements ISubjectAssistantService {
  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectRepo: ISubjectBaseRepository,
  ) {}

  async getMySubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.subjectAssistantRepo.findSubjectsByAssistant(assistantId);
  }

  async getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok || !accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.subjectAssistantRepo.findBySubject(subjectId);
  }

  async addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subjectResult.value.assistant.id !== ownerId) return Err("Samo vlasnik predmeta može dodavati asistente", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.subjectAssistantRepo.assign(subjectId, assistantId);
    if (!result.ok) return result;
    return Ok(undefined);
  }

  async removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (subjectResult.value.assistant.id !== ownerId) return Err("Samo vlasnik predmeta može uklanjati asistente", StatusByCode[ErrorCode.FORBIDDEN]);
    if (targetAssistantId === ownerId) return Err("Ne možete ukloniti sebe kao vlasnika", StatusByCode[ErrorCode.VALIDATION]);
    return this.subjectAssistantRepo.unassign(subjectId, targetAssistantId);
  }
}