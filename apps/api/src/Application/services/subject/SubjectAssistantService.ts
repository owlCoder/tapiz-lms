import { ISubjectAssistantService } from "../../../Domain/services/subject/ISubjectAssistantService";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { Subject } from "../../../Domain/models/Subject";
import { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../shared/result";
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
    if (!accessResult.ok || !accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return this.subjectAssistantRepo.findBySubject(subjectId);
  }

  async addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (subjectResult.value.assistant.id !== ownerId) return ErrCode(MessageCode.ONLY_OWNER_CAN_ADD_ASSISTANTS);
    const result = await this.subjectAssistantRepo.assign(subjectId, assistantId);
    if (!result.ok) return result;
    return Ok(undefined);
  }

  async removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok || !subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (subjectResult.value.assistant.id !== ownerId) return ErrCode(MessageCode.ONLY_OWNER_CAN_REMOVE_ASSISTANTS);
    if (targetAssistantId === ownerId) return ErrCode(MessageCode.CANNOT_REMOVE_SELF_AS_OWNER);
    return this.subjectAssistantRepo.unassign(subjectId, targetAssistantId);
  }
}