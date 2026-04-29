import { ISubjectAssistantService } from "../../Domain/services/subject/ISubjectAssistantService";
import { ISubjectEnrollmentService } from "../../Domain/services/subject/ISubjectEnrollmentService";
import { CreateSubjectDto } from "../../Domain/dto/subject/CreateSubjectDto";
import { Subject } from "../../Domain/models/Subject";
import { StudentSubject } from "../../Domain/models/StudentSubject";
import { SubjectAssistantDto } from "../../Domain/dto/subject/SubjectAssistantDto";
import { Result } from "../../core/Result";
import { ISubjectService } from "../../Domain/services/facades/ISubjectService";
import { ISubjectBaseService } from "../../Domain/services/subject/ISubjectBaseService";
import { PageQuery, PageResult } from "../../core/pagination";
import { Student } from "../../Domain/models/Student";

export class SubjectServiceFacade implements ISubjectService {
  constructor(
    private readonly baseService: ISubjectBaseService,
    private readonly assistantService: ISubjectAssistantService,
    private readonly enrollmentService: ISubjectEnrollmentService,
  ) { }

  // Core
  async getAll(): Promise<Result<Subject[]>> {
    return this.baseService.getAll();
  }
  async getByAssistant(assistantId: number): Promise<Result<Subject[]>> {
    return this.baseService.getByAssistant(assistantId);
  }
  async getById(id: number): Promise<Result<Subject>> {
    return this.baseService.getById(id);
  }
  async create(assistantId: number, dto: CreateSubjectDto): Promise<Result<Subject>> {
    return this.baseService.create(assistantId, dto);
  }
  async update(assistantId: number, subjectId: number, dto: Partial<CreateSubjectDto>): Promise<Result<Subject>> {
    return this.baseService.update(assistantId, subjectId, dto);
  }
  async deactivate(assistantId: number, subjectId: number): Promise<Result<void>> {
    return this.baseService.deactivate(assistantId, subjectId);
  }
  async activate(assistantId: number, subjectId: number): Promise<Result<void>> {
    return this.baseService.activate(assistantId, subjectId);
  }
  async getInactiveSubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.baseService.getInactiveSubjects(assistantId);
  }

  // Assistant management
  async getMySubjects(assistantId: number): Promise<Result<Subject[]>> {
    return this.assistantService.getMySubjects(assistantId);
  }
  async getSubjectAssistants(assistantId: number, subjectId: number): Promise<Result<SubjectAssistantDto[]>> {
    return this.assistantService.getSubjectAssistants(assistantId, subjectId);
  }
  async addAssistant(ownerId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    return this.assistantService.addAssistant(ownerId, subjectId, assistantId);
  }
  async removeAssistant(ownerId: number, subjectId: number, targetAssistantId: number): Promise<Result<void>> {
    return this.assistantService.removeAssistant(ownerId, subjectId, targetAssistantId);
  }

  // Enrollment
  async getStudentSubjects(studentId: number): Promise<Result<Subject[]>> {
    return this.enrollmentService.getStudentSubjects(studentId);
  }
  async getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>> {
    return this.enrollmentService.getSubjectStudents(subjectId);
  }
  getAvailableStudents(subjectId: number, query: PageQuery, filters: { smer?: string; enrollmentYear?: number; search?: string; }): Promise<Result<PageResult<Student>>> {
    return this.enrollmentService.getAvailableStudents(subjectId, query, filters);
  }
  async enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    return this.enrollmentService.enrollStudent(assistantId, subjectId, studentId);
  }
  async unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>> {
    return this.enrollmentService.unenrollStudent(assistantId, subjectId, studentId);
  }
}