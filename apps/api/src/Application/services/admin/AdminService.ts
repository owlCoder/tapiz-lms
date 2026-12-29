import bcrypt from "bcrypt";
import { randomBytes } from "crypto";
import { SALT_ROUNDS } from "../../../shared/config";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { FacultyManager } from "../../../Domain/models/FacultyManager";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { CreateFacultyManagerDto } from "../../../Domain/dto/admin/CreateFacultyManagerDto";
import type { InstitutionLinkDto } from "../../../Domain/dto/common/InstitutionLinkDto";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../shared/result";
import { PageQuery } from "../../../shared/pagination";

import type { RefreshTokenService } from "../auth/token/RefreshTokenService";

export class AdminService implements IAdminService {
  constructor(
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly sessions?: Pick<RefreshTokenService, "revokeAll">,
  ) {}

  // ── Faculty Managers ────────────────────────────────────────────────────────

  async getAllFacultyManagers(): Promise<Result<FacultyManager[]>> {
    return this.facultyManagerRepo.findAll();
  }

  async getFacultyManagersByFaculty(facultyId: number): Promise<Result<FacultyManager[]>> {
    return this.facultyManagerRepo.findByFaculty(facultyId);
  }

  async createFacultyManager(data: CreateFacultyManagerDto): Promise<Result<FacultyManager>> {
    const facultyResult = await this.facultyRepo.findById(data.facultyId);
    if (!facultyResult.ok) return facultyResult;
    if (!facultyResult.value) return ErrCode(MessageCode.FACULTY_NOT_FOUND);

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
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

  async resetFacultyManagerPassword(id: number): Promise<Result<{ temporaryPassword: string }>> {
    const managerResult = await this.facultyManagerRepo.findById(id);
    if (!managerResult.ok) return managerResult;
    if (!managerResult.value) return ErrCode(MessageCode.MANAGER_NOT_FOUND);

    const temporaryPassword = randomBytes(12).toString("base64url");

    const passwordHash = await bcrypt.hash(temporaryPassword, SALT_ROUNDS);
    const updateResult = await this.facultyManagerRepo.updatePassword(id, passwordHash);
    if (!updateResult.ok) return updateResult;
    await this.sessions?.revokeAll({ userId: id, role: "faculty_manager" });

    return Ok({ temporaryPassword });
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

  async updateAssistantInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>> {
    return this.assistantRepo.updateInstitution(id, data);
  }

  async activateAssistant(id: number, isActive: boolean): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(id);
    if (!result.ok) return result;
    const assistant = result.value;
    assistant.isActive = isActive;
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  // ── Students ────────────────────────────────────────────────────────────────

  async getAllStudentsPaged(query: PageQuery, search?: string, universityId?: number, facultyId?: number, smer?: string) {
    // Super-admin's global view must include students still pending faculty-manager
    // approval — unlike the faculty-scoped studentList route, which defaults to
    // approved-only and has a separate pending-approval endpoint.
    return this.studentRepo.findAllPaged(query, search, smer, undefined, undefined, undefined, universityId, facultyId, false);
  }

  async activateStudent(id: number, isActive: boolean): Promise<Result<void>> {
    return this.studentRepo.setActive(id, isActive);
  }

  async updateStudentFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>> {
    return this.studentRepo.updateFaculty(id, universityId, facultyId);
  }
}
