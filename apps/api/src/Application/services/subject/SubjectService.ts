import type { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import type { ISubjectBaseService } from "../../../Domain/services/subject/ISubjectBaseService";
import type { ISubjectAssistantService } from "../../../Domain/services/subject/ISubjectAssistantService";
import type { ISubjectEnrollmentService } from "../../../Domain/services/subject/ISubjectEnrollmentService";
import type { Result } from "../../../shared/result";
import type { Subject } from "../../../Domain/models/Subject";
import type { StudentSubject } from "../../../Domain/models/StudentSubject";
import type { SubjectAssistantDto } from "../../../Domain/dto/subject/SubjectAssistantDto";
import type { CreateSubjectDto } from "../../../Domain/dto/subject/CreateSubjectDto";
import type { StudentAvailabilityFiltersDto } from "../../../Domain/dto/subject/StudentAvailabilityFiltersDto";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Student } from "../../../Domain/models/Student";
import type { PlanType, UserRole } from "../../../Domain/types";
import type { SubjectStorageUsageDto } from "../../../Domain/dto/subject/SubjectStorageUsageDto";

export class SubjectService implements ISubjectService {
  constructor(
    private readonly base: ISubjectBaseService,
    private readonly assistantSvc: ISubjectAssistantService,
    private readonly enrollmentSvc: ISubjectEnrollmentService,
  ) {}

  getAll(): Promise<Result<Subject[]>> { return this.base.getAll(); }
  getByAssistant(assistantId: number): Promise<Result<Subject[]>> { return this.base.getByAssistant(assistantId); }
  getById(id: number): Promise<Result<Subject>> { return this.base.getById(id); }
  create(assistantId: number, dto: CreateSubjectDto, plan?: PlanType): Promise<Result<Subject>> { return this.base.create(assistantId, dto, plan); }
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> { return this.base.update(assistantId, subjectId, dto); }
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>> { return this.base.deactivate(assistantId, subjectId); }
  activate(assistantId: number, subjectId: number, plan?: PlanType): Promise<Result<void>> { return this.base.activate(assistantId, subjectId, plan); }
  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> { return this.base.getInactiveSubjects(assistantId); }
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> { return this.base.reorder(assistantId, orderedIds); }

  getMySubjects(assistantId: number): Promise<Result<Subject[]>> { return this.assistantSvc.getMySubjects(assistantId); }
  getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> { return this.assistantSvc.getSubjectAssistants(assistantId, subjectId); }
  addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> { return this.assistantSvc.addAssistant(ownerId, subjectId, assistantId); }
  removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> { return this.assistantSvc.removeAssistant(ownerId, subjectId, targetAssistantId); }
  getStorageUsage(requesterId: number, requesterRole: UserRole, subjectId: number): Promise<Result<SubjectStorageUsageDto>> { return this.assistantSvc.getStorageUsage(requesterId, requesterRole, subjectId); }

  getStudentSubjects(studentId: number): Promise<Result<Subject[]>> { return this.enrollmentSvc.getStudentSubjects(studentId); }
  getSubjectStudents(assistantId: number, subjectId: number): Promise<Result<StudentSubject[]>> { return this.enrollmentSvc.getSubjectStudents(assistantId, subjectId); }
  getSubjectStudentsPaged(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<StudentSubject>>> { return this.enrollmentSvc.getSubjectStudentsPaged(assistantId, subjectId, query, filters); }
  getAvailableStudents(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>> { return this.enrollmentSvc.getAvailableStudents(assistantId, subjectId, query, filters); }
  getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>> { return this.enrollmentSvc.getBrowsableSubjects(studentId); }
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> { return this.enrollmentSvc.enrollStudent(assistantId, subjectId, studentId); }
  enrollStudentsBulk(assistantId: number, subjectId: number, studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>> { return this.enrollmentSvc.enrollStudentsBulk(assistantId, subjectId, studentIds); }
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> { return this.enrollmentSvc.unenrollStudent(assistantId, subjectId, studentId); }
  selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>> { return this.enrollmentSvc.selfEnrollStudent(studentId, subjectId); }
  selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> { return this.enrollmentSvc.selfUnenrollStudent(studentId, subjectId); }
  enrollByCode(studentId: number, code: string): Promise<Result<Subject>> { return this.enrollmentSvc.enrollByCode(studentId, code); }
  regenerateEnrollCode(assistantId: number, subjectId: number): Promise<Result<string>> { return this.enrollmentSvc.regenerateEnrollCode(assistantId, subjectId); }
}
