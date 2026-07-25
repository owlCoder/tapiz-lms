import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { Result } from "../../../shared/result";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import type { Subject } from "../../../Domain/models/Subject";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { ChairUpdateDto, CreateFacultyAssistantDto, DepartmentUpdateDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";
import { FacultyManagerDepartmentService } from "./FacultyManagerDepartmentService";
import { FacultyManagerAssistantService } from "./FacultyManagerAssistantService";
import { FacultyManagerStudentService } from "./FacultyManagerStudentService";
import { FacultyManagerStudyProgramService } from "./FacultyManagerStudyProgramService";

export class FacultyManagerService implements IFacultyManagerService {
  private readonly departmentService: FacultyManagerDepartmentService;
  private readonly assistantService: FacultyManagerAssistantService;
  private readonly studentService: FacultyManagerStudentService;
  private readonly studyProgramService: FacultyManagerStudyProgramService;

  constructor(
    private readonly fmRepo: IFacultyManagerRepository,
    assistantRepo: IAssistantRepository,
    studentRepo: IStudentBaseRepository,
    departmentRepo: IDepartmentRepository,
    chairRepo: IChairRepository,
    facultyRepo?: IFacultyRepository,
    studyProgramRepo?: IStudyProgramRepository,
    subjectAssistantRepo?: ISubjectAssistantBaseRepository,
    subjectRepo?: ISubjectBaseRepository,
  ) {
    this.departmentService = new FacultyManagerDepartmentService(departmentRepo, chairRepo, subjectRepo);
    this.assistantService = new FacultyManagerAssistantService(assistantRepo, facultyRepo, subjectAssistantRepo, departmentRepo, chairRepo);
    this.studentService = new FacultyManagerStudentService(studentRepo);
    this.studyProgramService = new FacultyManagerStudyProgramService(studyProgramRepo);
  }

  // ── Profile ─────────────────────────────────────────────────────────────────

  async getProfile(managerId: number) {
    return this.fmRepo.findById(managerId);
  }

  // ── Departments ─────────────────────────────────────────────────────────────

  async getDepartments(facultyId: number): Promise<Result<Department[]>> {
    return this.departmentService.getDepartments(facultyId);
  }

  async createDepartment(facultyId: number, name: string, shortName?: string): Promise<Result<Department>> {
    return this.departmentService.createDepartment(facultyId, name, shortName);
  }

  async updateDepartment(id: number, facultyId: number, data: DepartmentUpdateDto): Promise<Result<Department>> {
    return this.departmentService.updateDepartment(id, facultyId, data);
  }

  async deleteDepartment(id: number, facultyId: number): Promise<Result<void>> {
    return this.departmentService.deleteDepartment(id, facultyId);
  }

  // ── Chairs ──────────────────────────────────────────────────────────────────

  async getChairs(departmentId: number, facultyId: number): Promise<Result<Chair[]>> {
    return this.departmentService.getChairs(departmentId, facultyId);
  }

  async createChair(departmentId: number, facultyId: number, name: string, shortName?: string): Promise<Result<Chair>> {
    return this.departmentService.createChair(departmentId, facultyId, name, shortName);
  }

  async updateChair(id: number, facultyId: number, data: ChairUpdateDto): Promise<Result<Chair>> {
    return this.departmentService.updateChair(id, facultyId, data);
  }

  async deleteChair(id: number, facultyId: number): Promise<Result<void>> {
    return this.departmentService.deleteChair(id, facultyId);
  }

  async getDepartmentSubjects(facultyId: number, studyProgramId?: number) {
    return this.departmentService.getSubjects(facultyId, studyProgramId);
  }

  async assignSubjectDepartment(subjectId: number, facultyId: number, departmentId: number | null): Promise<Result<void>> {
    return this.departmentService.assignSubjectDepartment(subjectId, facultyId, departmentId);
  }

  // ── Assistants ──────────────────────────────────────────────────────────────

  async getAssistants(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>> {
    return this.assistantService.getAssistants(facultyId);
  }

  async assignAssistantToChair(assistantId: number, facultyId: number, chairId: number | null, departmentId: number | null): Promise<Result<void>> {
    return this.assistantService.assignAssistantToChair(assistantId, facultyId, chairId, departmentId);
  }

  async getAssistantById(id: number, facultyId: number): Promise<Result<Assistant>> {
    return this.assistantService.getAssistantById(id, facultyId);
  }

  async updateAssistant(id: number, facultyId: number, data: Partial<Pick<Assistant, "firstName" | "lastName" | "email" | "departmentId" | "chairId">>): Promise<Result<void>> {
    return this.assistantService.updateAssistant(id, facultyId, data);
  }

  async activateAssistant(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    return this.assistantService.activateAssistant(id, facultyId, isActive);
  }

  async createAssistant(facultyId: number, data: CreateFacultyAssistantDto): Promise<Result<Assistant>> {
    return this.assistantService.createAssistant(facultyId, data);
  }

  async getAssistantSubjects(id: number, facultyId: number): Promise<Result<Subject[]>> {
    return this.assistantService.getAssistantSubjects(id, facultyId);
  }

  // ── Students ────────────────────────────────────────────────────────────────

  async getStudents(facultyId: number) {
    return this.studentService.getStudents(facultyId);
  }

  async getStudentById(id: number, facultyId: number) {
    return this.studentService.getStudentById(id, facultyId);
  }

  async getPendingStudents(facultyId: number) {
    return this.studentService.getPendingStudents(facultyId);
  }

  async activateStudent(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    return this.studentService.activateStudent(id, facultyId, isActive);
  }

  async approveStudent(id: number, facultyId: number): Promise<Result<void>> {
    return this.studentService.approveStudent(id, facultyId);
  }

  // ── Study Programs ───────────────────────────────────────────────────────────

  async getStudyPrograms(facultyId: number): Promise<Result<StudyProgram[]>> {
    return this.studyProgramService.getStudyPrograms(facultyId);
  }

  async createStudyProgram(facultyId: number, name: string, shortName: string, fullName?: string, englishName?: string): Promise<Result<StudyProgram>> {
    return this.studyProgramService.createStudyProgram(facultyId, name, shortName, fullName, englishName);
  }

  async updateStudyProgram(id: number, facultyId: number, data: { name?: string; shortName?: string; fullName?: string | null; englishName?: string | null }): Promise<Result<StudyProgram>> {
    return this.studyProgramService.updateStudyProgram(id, facultyId, data);
  }

  async setStudyProgramActive(id: number, facultyId: number, isActive: boolean): Promise<Result<StudyProgram>> {
    return this.studyProgramService.setStudyProgramActive(id, facultyId, isActive);
  }
}
