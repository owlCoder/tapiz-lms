import { Result } from "../../../core/Result";
import { Subject } from "../../models/Subject";
import { CreateSubjectDto } from "../../dto/subject/CreateSubjectDto";

export interface ISubjectBaseService {
  getAll(): Promise<Result<Subject[]>>;
  getById(id: number): Promise<Result<Subject>>;
  getByAssistant(assistantId: number): Promise<Result<Subject[]>>; // subjects where assistant is owner
  create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>>;
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>>;
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>>;
  activate(assistantId: number, subjectId: number): Promise<Result<void>>;
  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>>;
}