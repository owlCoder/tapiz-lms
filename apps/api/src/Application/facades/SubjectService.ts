import { ISubjectAssistantService } from "../../Domain/services/subject/ISubjectAssistantService";
import { ISubjectEnrollmentService } from "../../Domain/services/subject/ISubjectEnrollmentService";
import { CreateSubjectDto } from "../../Domain/dto/subject/CreateSubjectDto";
import { Subject } from "../../Domain/models/Subject";
import { StudentSubject } from "../../Domain/models/StudentSubject";
import { SubjectAssistantDto } from "../../Domain/dto/subject/SubjectAssistantDto";
import { Result } from "../../shared/result";
import { ISubjectService } from "../../Domain/services/facades/ISubjectService";
import { ISubjectBaseService } from "../../Domain/services/subject/ISubjectBaseService";
import { PageQuery, PageResult } from "../../shared/pagination";
import { Student } from "../../Domain/models/Student";

export class SubjectServiceFacade implements ISubjectService {
  constructor(
    private readonly baseService: ISubjectBaseService,
    private readonly assistantService: ISubjectAssistantService,
    private readonly enrollmentService: ISubjectEnrollmentService,
  ) { }

  getAll(): Promise<Result<Subject[]>> { return this.baseService.getAll(); }
  getByAssistant(assistantId: number): Promise<Result<Subject[]>> { return this.baseService.getByAssistant(assistantId); }
  getById(id: number): Promise<Result<Subject>> { return this.baseService.getById(id); }
  create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>> { return this.baseService.create(assistantId, dto); }
  update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> { return this.baseService.update(assistantId, subjectId, dto); }
  deactivate(assistantId: number, subjectId: number): Promise<Result<void>> { return this.baseService.deactivate(assistantId, subjectId); }
  activate(assistantId: number, subjectId: number): Promise<Result<void>> { return this.baseService.activate(assistantId, subjectId); }
  getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> { return this.baseService.getInactiveSubjects(assistantId); }
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>> { return this.baseService.reorder(assistantId, orderedIds); }

  getMySubjects(assistantId: number): Promise<Result<Subject[]>> { return this.assistantService.getMySubjects(assistantId); }
  getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> { return this.assistantService.getSubjectAssistants(assistantId, subjectId); }
  addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> { return this.assistantService.addAssistant(ownerId, subjectId, assistantId); }
  removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> { return this.assistantService.removeAssistant(ownerId, subjectId, targetAssistantId); }

  getStudentSubjects(studentId: number): Promise<Result<Subject[]>> { return this.enrollmentService.getStudentSubjects(studentId); }
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> { return this.enrollmentService.getSubjectStudents(subjectId); }
  getAvailableStudents(subjectId: number, query: PageQuery, filters: { smer?: string; enrollmentYear?: number; search?: string }): Promise<Result<PageResult<Student>>> { return this.enrollmentService.getAvailableStudents(subjectId, query, filters); }
  getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>> { return this.enrollmentService.getBrowsableSubjects(studentId); }
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> { return this.enrollmentService.enrollStudent(assistantId, subjectId, studentId); }
  enrollStudentsBulk(assistantId: number, subjectId: number, studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>> { return this.enrollmentService.enrollStudentsBulk(assistantId, subjectId, studentIds); }
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> { return this.enrollmentService.unenrollStudent(assistantId, subjectId, studentId); }
  selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>> { return this.enrollmentService.selfEnrollStudent(studentId, subjectId); }
  selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>> { return this.enrollmentService.selfUnenrollStudent(studentId, subjectId); }
}
