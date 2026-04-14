import type { Result } from "../../core/Result";
import type { Subject } from "../../Domain/models/Subject";
import type { StudentSubject } from "../../Domain/models/StudentSubject";
import type { SubjectAssistantDto } from "../dto/subject/SubjectAssistantDto";
import type { CreateSubjectDto } from "../dto/subject/CreateSubjectDto";

export interface ISubjectService {
  getAll(): Promise<Result<Subject[]>>;
  getByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  getMySubjects(assistantId: number): Promise<Result<Subject[]>>;
  getById(id: number): Promise<Result<Subject>>;
  create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>>;
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>>;
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>>;
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>>;
  addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>>;
  removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;

  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>>;
  activate(assistantId: number, subjectId: number): Promise<Result<void>>;
}
