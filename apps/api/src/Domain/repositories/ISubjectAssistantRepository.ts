import { Result } from "../../core/Result";
import { Subject } from "../../entities/Subject";

export interface SubjectAssistantDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isOwner: boolean;
}

export interface ISubjectAssistantRepository {
  hasAccess(assistantId: number, subjectId: number): Promise<Result<boolean>>;
  findBySubject(subjectId: number): Promise<Result<SubjectAssistantDto[]>>;
  findSubjectsByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  assign(subjectId: number, assistantId: number): Promise<Result<void>>;
  unassign(subjectId: number, assistantId: number): Promise<Result<void>>;
}
