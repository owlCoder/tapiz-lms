import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";
import { SubjectAssistantDto } from "../../dto/subject/SubjectAssistantDto";
import type { SubjectStorageUsageDto } from "../../dto/subject/SubjectStorageUsageDto";
import type { UserRole } from "../../types";

export interface ISubjectAssistantService {
  getMySubjects(assistantId: number): Promise<Result<Subject[]>>; // subjects where assistant is assigned (owner or co-assistant)
  getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>>;
  addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>>;
  removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>>;
  getStorageUsage(requesterId: number, requesterRole: UserRole, subjectId: number): Promise<Result<SubjectStorageUsageDto>>;
}