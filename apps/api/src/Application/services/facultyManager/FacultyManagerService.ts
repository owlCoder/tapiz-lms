import bcrypt from "bcryptjs";
import { SALT_ROUNDS } from "../../../shared/config";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { Department } from "../../../Domain/models/Department";
import type { Chair } from "../../../Domain/models/Chair";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { ChairUpdateDto, CreateFacultyAssistantDto, DepartmentUpdateDto } from "../../../Domain/dto/facultyManager/FacultyManagerPayloadDto";

export class FacultyManagerService implements IFacultyManagerService {
  constructor(
    private readonly fmRepo: IFacultyManagerRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly departmentRepo: IDepartmentRepository,
    private readonly chairRepo: IChairRepository,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly studyProgramRepo?: IStudyProgramRepository,
  ) {}

  // ── Profile ─────────────────────────────────────────────────────────────────

  async getProfile(managerId: number) {
    return this.fmRepo.findById(managerId);
  }

  // ── Departments ─────────────────────────────────────────────────────────────

  async getDepartments(facultyId: number): Promise<Result<Department[]>> {
    return this.departmentRepo.findByFaculty(facultyId);
  }

  async createDepartment(facultyId: number, name: string, shortName?: string): Promise<Result<Department>> {
    return this.departmentRepo.create({ facultyId, name, shortName: shortName ?? null, isActive: true });
  }

  async updateDepartment(id: number, facultyId: number, data: DepartmentUpdateDto): Promise<Result<Department>> {
    const dept = await this.departmentRepo.findById(id);
    if (!dept.ok) return dept;
    if (!dept.value || dept.value.facultyId !== facultyId) {
      return Err("Departman nije pronađen ili ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.departmentRepo.update(id, data);
  }

  async deleteDepartment(id: number, facultyId: number): Promise<Result<void>> {
    const dept = await this.departmentRepo.findById(id);
    if (!dept.ok) return dept;
    if (!dept.value || dept.value.facultyId !== facultyId) {
      return Err("Departman nije pronađen ili ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.departmentRepo.delete(id);
  }

  // ── Chairs ──────────────────────────────────────────────────────────────────

  async getChairs(departmentId: number, facultyId: number): Promise<Result<Chair[]>> {
    const dept = await this.departmentRepo.findById(departmentId);
    if (!dept.ok) return dept;
    if (!dept.value || dept.value.facultyId !== facultyId) {
      return Err("Departman ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.chairRepo.findByDepartment(departmentId);
  }

  async createChair(departmentId: number, facultyId: number, name: string, shortName?: string): Promise<Result<Chair>> {
    const dept = await this.departmentRepo.findById(departmentId);
    if (!dept.ok) return dept;
    if (!dept.value || dept.value.facultyId !== facultyId) {
      return Err("Departman ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.chairRepo.create({ departmentId, name, shortName: shortName ?? null, isActive: true });
  }

  async updateChair(id: number, facultyId: number, data: ChairUpdateDto): Promise<Result<Chair>> {
    const chair = await this.chairRepo.findById(id);
    if (!chair.ok) return chair;
    if (!chair.value) return Err("Katedra nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    const dept = await this.departmentRepo.findById(chair.value.departmentId);
    if (!dept.ok || !dept.value || dept.value.facultyId !== facultyId) {
      return Err("Katedra ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.chairRepo.update(id, data);
  }

  async deleteChair(id: number, facultyId: number): Promise<Result<void>> {
    const chair = await this.chairRepo.findById(id);
    if (!chair.ok) return chair;
    if (!chair.value) return Err("Katedra nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    const dept = await this.departmentRepo.findById(chair.value.departmentId);
    if (!dept.ok || !dept.value || dept.value.facultyId !== facultyId) {
      return Err("Katedra ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.chairRepo.delete(id);
  }

  // ── Assistants ──────────────────────────────────────────────────────────────

  async getAssistants(facultyId: number): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email" | "isActive" | "departmentId" | "chairId">[]>> {
    return this.assistantRepo.findByFaculty(facultyId);
  }

  async assignAssistantToChair(assistantId: number, facultyId: number, chairId: number | null, departmentId: number | null): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Asistent ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    const updated = { ...result.value, chairId, departmentId };
    await this.assistantRepo.update(updated as Assistant);
    return Ok(undefined);
  }

  async getAssistantById(id: number, facultyId: number): Promise<Result<Assistant>> {
    const result = await this.assistantRepo.findById(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Asistent ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return result;
  }

  async updateAssistant(id: number, facultyId: number, data: Partial<Pick<Assistant, "firstName" | "lastName" | "email" | "departmentId" | "chairId">>): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Asistent ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    const updated = { ...result.value, ...data };
    await this.assistantRepo.update(updated as Assistant);
    return Ok(undefined);
  }

  async activateAssistant(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Asistent ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    const updated = { ...result.value, isActive };
    await this.assistantRepo.update(updated as Assistant);
    return Ok(undefined);
  }

  async createAssistant(facultyId: number, data: CreateFacultyAssistantDto): Promise<Result<Assistant>> {
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    let universityId: number | null = null;
    if (this.facultyRepo) {
      const fac = await this.facultyRepo.findById(facultyId);
      if (fac.ok) universityId = fac.value?.universityId ?? null;
    }
    return this.assistantRepo.save({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      passwordHash,
      facultyId,
      universityId,
      departmentId: data.departmentId ?? null,
      chairId: data.chairId ?? null,
      isActive: true,
      twoFactorEnabled: false,
      twoFactorMethod: "email",
    });
  }

  // ── Students ────────────────────────────────────────────────────────────────

  async getStudents(facultyId: number) {
    return this.studentRepo.findByFaculty(facultyId);
  }

  async getStudentById(id: number, facultyId: number) {
    const result = await this.studentRepo.findByIdFull(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Student ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return result;
  }

  async getPendingStudents(facultyId: number) {
    return this.studentRepo.findPendingByFaculty(facultyId);
  }

  async activateStudent(id: number, facultyId: number, isActive: boolean): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Student ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.studentRepo.setActive(id, isActive);
  }

  async approveStudent(id: number, facultyId: number): Promise<Result<void>> {
    const result = await this.studentRepo.findByIdFull(id);
    if (!result.ok) return result;
    if (result.value.facultyId !== facultyId) {
      return Err("Student ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.studentRepo.setApproved(id, true);
  }

  // ── Study Programs ───────────────────────────────────────────────────────────

  async getStudyPrograms(facultyId: number): Promise<Result<StudyProgram[]>> {
    if (!this.studyProgramRepo) return Err("Repozitorijum smerova nije dostupan", StatusByCode[ErrorCode.INTERNAL]);
    return this.studyProgramRepo.findByFaculty(facultyId);
  }

  async createStudyProgram(facultyId: number, name: string, shortName: string, fullName?: string, englishName?: string): Promise<Result<StudyProgram>> {
    if (!this.studyProgramRepo) return Err("Repozitorijum smerova nije dostupan", StatusByCode[ErrorCode.INTERNAL]);
    return this.studyProgramRepo.create({ facultyId, name, shortName, fullName: fullName ?? null, englishName: englishName ?? null, isActive: true });
  }

  async setStudyProgramActive(id: number, facultyId: number, isActive: boolean): Promise<Result<StudyProgram>> {
    if (!this.studyProgramRepo) return Err("Repozitorijum smerova nije dostupan", StatusByCode[ErrorCode.INTERNAL]);
    const sp = await this.studyProgramRepo.findById(id);
    if (!sp.ok) return sp;
    if (!sp.value || sp.value.facultyId !== facultyId) {
      return Err("Smer nije pronađen ili ne pripada vašem fakultetu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return this.studyProgramRepo.setActive(id, isActive);
  }
}
