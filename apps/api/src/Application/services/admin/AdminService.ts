import bcrypt from "bcryptjs";
import type { SuperAdminRepository } from "../../../Infrastructure/repositories/SuperAdminRepository";
import type { FacultyManagerRepository } from "../../../Infrastructure/repositories/FacultyManagerRepository";
import type { AssistantRepository } from "../../../Infrastructure/repositories/assistant/AssistantRepository";
import type { StudentBaseRepository } from "../../../Infrastructure/repositories/student/StudentBaseRepository";
import type { UniversityRepository } from "../../../Infrastructure/repositories/institution/UniversityRepository";
import type { FacultyRepository } from "../../../Infrastructure/repositories/institution/FacultyRepository";
import type { DepartmentRepository } from "../../../Infrastructure/repositories/institution/DepartmentRepository";
import type { ChairRepository } from "../../../Infrastructure/repositories/institution/ChairRepository";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { PageQuery } from "../../../shared/pagination";

export class AdminService {
  constructor(
    private readonly superAdminRepo: SuperAdminRepository,
    private readonly facultyManagerRepo: FacultyManagerRepository,
    private readonly assistantRepo: AssistantRepository,
    private readonly studentRepo: StudentBaseRepository,
    private readonly universityRepo: UniversityRepository,
    private readonly facultyRepo: FacultyRepository,
    private readonly departmentRepo: DepartmentRepository,
    private readonly chairRepo: ChairRepository,
  ) {}

  // ── Faculty Managers ────────────────────────────────────────────────────────

  async getAllFacultyManagers(): ReturnType<FacultyManagerRepository["findAll"]> {
    return this.facultyManagerRepo.findAll();
  }

  async getFacultyManagersByFaculty(facultyId: number): ReturnType<FacultyManagerRepository["findByFaculty"]> {
    return this.facultyManagerRepo.findByFaculty(facultyId);
  }

  async createFacultyManager(data: {
    facultyId: number;
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  }): Promise<Result<FacultyManager>> {
    const facultyResult = await this.facultyRepo.findById(data.facultyId);
    if (!facultyResult.ok) return facultyResult;
    if (!facultyResult.value) return Err("Fakultet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const passwordHash = await bcrypt.hash(data.password, 12);
    return this.facultyManagerRepo.create({
      facultyId: data.facultyId,
      email: data.email,
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      twoFactorEnabled: true,
      twoFactorMethod: "totp",
      isActive: true,
    });
  }

  async updateFacultyManager(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>> {
    return this.facultyManagerRepo.update(id, data);
  }

  async deleteFacultyManager(id: number): Promise<Result<void>> {
    return this.facultyManagerRepo.delete(id);
  }

  // ── Assistants ──────────────────────────────────────────────────────────────

  async getAllAssistantsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number) {
    return this.assistantRepo.findAllPaged(query, search, universityId, facultyId);
  }

  async getAssistantById(id: number) {
    return this.assistantRepo.findById(id);
  }

  async updateAssistantPlan(id: number, plan: string, planExpiresAt: Date | null): Promise<Result<void>> {
    try {
      const result = await this.assistantRepo.findById(id);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      (assistant as any).plan = plan;
      (assistant as any).planExpiresAt = planExpiresAt;
      (assistant as any).planUpdatedAt = new Date();
      await this.assistantRepo.update(assistant);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju plana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateAssistantInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>> {
    return this.assistantRepo.updateInstitution(id, data);
  }

  async activateAssistant(id: number, isActive: boolean): Promise<Result<void>> {
    try {
      const result = await this.assistantRepo.findById(id);
      if (!result.ok) return result;
      const assistant = result.value;
      assistant.isActive = isActive;
      await this.assistantRepo.update(assistant);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ── Students ────────────────────────────────────────────────────────────────

  async getAllStudentsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number, smer?: string) {
    return this.studentRepo.findAllPaged(query, search, smer, undefined, undefined, undefined, universityId, facultyId);
  }

  async activateStudent(id: number, isActive: boolean): Promise<Result<void>> {
    return this.studentRepo.setActive(id, isActive);
  }

  async updateStudentFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>> {
    return this.studentRepo.updateFaculty(id, universityId, facultyId);
  }
}
