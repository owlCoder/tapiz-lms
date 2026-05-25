import { Result } from "@shared/result";
import { Subject } from "@Domain/models/Subject";
import { SubjectAssistantDto } from "@Domain/dto/subject/SubjectAssistantDto";

export interface ISubjectAssistantBaseRepository {
  hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>>;
  findBySubject(subjectId: number): Promise<Result<SubjectAssistantDto[]>>;
  findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  assign(subjectId: number, assistantId: number): Promise<Result<void>>;
  unassign(subjectId: number, assistantId: number): Promise<Result<void>>;
}
