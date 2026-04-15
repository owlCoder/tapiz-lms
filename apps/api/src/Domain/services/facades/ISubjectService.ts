import type { Result } from "../../../core/Result";
import { CreateSubjectDto } from "../../dto/subject/CreateSubjectDto";
import { SubjectAssistantDto } from "../../dto/subject/SubjectAssistantDto";
import { StudentSubject } from "../../models/StudentSubject";
import { Subject } from "../../models/Subject";

export interface ISubjectService {
  // ───── SubjectCoreService ─────────────────────────────────────────────
  getAll(): Promise<Result<Subject[]>>;
  getByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  getById(id: number): Promise<Result<Subject>>;
  create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>>;
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>>;
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>>;
  activate(assistantId: number, subjectId: number): Promise<Result<void>>;
  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>>;

  // ───── SubjectAssistantService ────────────────────────────────────────
  getMySubjects(assistantId: number): Promise<Result<Subject[]>>;
  getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>>;
  addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>>;
  removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>>;

  // ───── SubjectEnrollmentService ───────────────────────────────────────
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
}