import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";
import { CreateSubjectDto } from "../../dto/subject/CreateSubjectDto";

export interface ISubjectBaseService {
  getAll(): Promise<Result<Subject[]>>;
  getById(id: number): Promise<Result<Subject>>;
  getByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>>;
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>>;
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>>;
  activate(assistantId: number, subjectId: number): Promise<Result<void>>;
  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>>;
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
}
