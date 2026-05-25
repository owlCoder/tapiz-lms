import bcrypt from "bcryptjs";
import { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Err, Ok } from "../../../shared/result";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { ILoginService } from "../../../Domain/services/auth/ILoginService";
import { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { ITokenService } from "../../../Domain/services/auth/token/ITokenService";
import type { PlanService } from "../plan/PlanService";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { ISuperAdminRepository } from "../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";

import type { Assistant } from "../../../Domain/models/Assistant";
import type { Student } from "../../../Domain/models/Student";
import type { PlanType } from "../../../Domain/types";

// Isti bcrypt delay kada korisnik ne postoji — sprečava timing napad koji otkriva validne emailove
const DUMMY_HASH = "$2b$12$invalidhashfortimingnoopXXXXXXXXXXXXXXXXXX";

export class LoginService implements ILoginService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly tokenService: ITokenService,
    private readonly planService: PlanService,
    private readonly universityRepo: IUniversityRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
  ) {}

  private async comparePasswordOrDummy(password: string, hash?: string | null): Promise<boolean> {
    if (!hash) {
      await bcrypt.compare(password, DUMMY_HASH);
      return false;
    }
    return bcrypt.compare(password, hash);
  }

  private async buildAssistantToken(assistant: Assistant): Promise<string> {
    const [effectivePlan, univRes, facRes] = await Promise.all([
      this.planService.resolveEffectivePlan(assistant),
      assistant.universityId ? this.universityRepo.findById(assistant.universityId) : Promise.resolve(null),
      assistant.facultyId ? this.facultyRepo.findById(assistant.facultyId) : Promise.resolve(null),
    ]);

    return this.tokenService.generateToken(
      assistant.id, assistant.email, "assistant", assistant.firstName, assistant.lastName,
      effectivePlan,
      {
        universityId:        assistant.universityId,
        universityShortName: univRes?.ok ? (univRes.value?.shortName ?? null) : null,
        universityName:      univRes?.ok ? (univRes.value?.name      ?? null) : null,
        facultyId:           assistant.facultyId,
        facultyShortName:    facRes?.ok  ? (facRes.value?.shortName  ?? null) : null,
        facultyName:         facRes?.ok  ? (facRes.value?.name       ?? null) : null,
        departmentId:        assistant.departmentId,
        chairId:             assistant.chairId,
        facultyLogoUrl:      facRes?.ok  ? (facRes.value?.logoUrl    ?? null) : null,
      },
    );
  }

  private async buildStudentToken(student: Student): Promise<string> {
    const [univRes, facRes] = await Promise.all([
      student.universityId ? this.universityRepo.findById(student.universityId) : Promise.resolve(null),
      student.facultyId ? this.facultyRepo.findById(student.facultyId) : Promise.resolve(null),
    ]);

    return this.tokenService.generateToken(student.id, student.email, "student", student.firstName, student.lastName, undefined, {
      universityId:        student.universityId ?? null,
      universityShortName: univRes?.ok ? (univRes.value?.shortName ?? null) : null,
      universityName:      univRes?.ok ? (univRes.value?.name      ?? null) : null,
      facultyId:           student.facultyId ?? null,
      facultyShortName:    facRes?.ok  ? (facRes.value?.shortName  ?? null) : null,
      facultyName:         facRes?.ok  ? (facRes.value?.name       ?? null) : null,
      facultyLogoUrl:      null,
      departmentId:        null,
      chairId:             null,
    });
  }

  private async buildFacultyManagerToken(fmId: number, fmEmail: string, fmFirstName: string, fmLastName: string, facultyId: number): Promise<string> {
    const facRes = await this.facultyRepo.findById(facultyId);
    const faculty = facRes?.ok ? facRes.value : null;
    const univId = faculty?.universityId ?? null;
    const univRes = univId
      ? await this.universityRepo.findById(univId)
      : null;
    const university = univRes?.ok ? univRes.value : null;

    const fmPlan: PlanType = await this.planService.resolveEffectivePlanByInstitution({ facultyId, universityId: univId });

    return this.tokenService.generateToken(
      fmId,
      fmEmail,
      "faculty_manager",
      fmFirstName,
      fmLastName,
      fmPlan,
      {
        universityId: univId,
        universityShortName: university?.shortName ?? null,
        universityName: university?.name ?? null,
        facultyId,
        facultyShortName: faculty?.shortName ?? null,
        facultyName: faculty?.name ?? null,
        departmentId: null,
        chairId: null,
        facultyLogoUrl: faculty?.logoUrl ?? null,
      },
    );
  }

  private buildAdminTempToken(id: number, role: "super_admin" | "faculty_manager"): string {
    return this.tokenService.generateTempToken(id, role);
  }

  async login(email: string, password: string): Promise<Result<LoginResult>> {
    const [superAdminResult, facultyManagerResult, assistantResult, studentResult] = await Promise.all([
      this.superAdminRepo.findByEmail(email),
      this.facultyManagerRepo.findByEmail(email),
      this.assistantRepo.findByEmail(email),
      this.studentRepo.findByEmail(email),
    ]);

    if (!superAdminResult.ok) return superAdminResult;
    if (!facultyManagerResult.ok) return facultyManagerResult;
    if (!assistantResult.ok) return assistantResult;
    if (!studentResult.ok) return studentResult;

    const superAdmin = superAdminResult.value;
    const facultyManager = facultyManagerResult.value;
    const assistant = assistantResult.value;
    const student = studentResult.value;

    const saMatch = await this.comparePasswordOrDummy(password, superAdmin?.passwordHash);
    if (superAdmin && saMatch) {
      if (!superAdmin.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
      if (!superAdmin.totpSecret) {
        const tempToken = this.buildAdminTempToken(superAdmin.id, "super_admin");
        return Ok({ requiresTotpSetup: true, tempToken, role: "super_admin", email, firstName: superAdmin.firstName, lastName: superAdmin.lastName });
      }
      await this.superAdminRepo.updateLastLogin(superAdmin.id, new Date());
      await this.twoFactorService.storeIdentity(email, { id: superAdmin.id, role: "super_admin" });
      return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email });
    }

    const fmMatch = await this.comparePasswordOrDummy(password, facultyManager?.passwordHash);
    if (facultyManager && fmMatch) {
      if (!facultyManager.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
      if (!facultyManager.totpSecret) {
        const tempToken = this.buildAdminTempToken(facultyManager.id, "faculty_manager");
        return Ok({ requiresTotpSetup: true, tempToken, role: "faculty_manager", email, firstName: facultyManager.firstName, lastName: facultyManager.lastName });
      }
      await this.facultyManagerRepo.updateLastLogin(facultyManager.id, new Date());
      await this.twoFactorService.storeIdentity(email, { id: facultyManager.id, role: "faculty_manager" });
      return Ok({ twoFactorRequired: true, twoFactorMethod: "totp", email });
    }

    const assistantMatch = await this.comparePasswordOrDummy(password, assistant?.passwordHash);
    if (assistant && assistantMatch) {
      if (!assistant.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
      if (assistant.twoFactorEnabled) {
        const method = (assistant.twoFactorMethod as "email" | "totp") ?? "email";
        if (method === "email") {
          await this.twoFactorService.sendCode(email, { id: assistant.id, role: "assistant" });
        } else {
          await this.twoFactorService.storeIdentity(email, { id: assistant.id, role: "assistant" });
        }
        return Ok({ twoFactorRequired: true, twoFactorMethod: method, email });
      }
      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    const studentMatch = await this.comparePasswordOrDummy(password, student?.passwordHash);
    if (student && studentMatch) {
      if (!student.isActive) return Err("Nalog je deaktiviran. Kontaktirajte administratora.", StatusByCode[ErrorCode.UNAUTHORIZED]);
      if (student.twoFactorEnabled) {
        const method = (student.twoFactorMethod as "email" | "totp") ?? "email";
        if (method === "email") {
          await this.twoFactorService.sendCode(email, { id: student.id, role: "student" });
        } else {
          await this.twoFactorService.storeIdentity(email, { id: student.id, role: "student" });
        }
        return Ok({ twoFactorRequired: true, twoFactorMethod: method, email });
      }
      const token = await this.buildStudentToken(student);
      return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt });
    }

    return Err("Pogrešan email ili lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    const verifyResult = await this.twoFactorService.verifyCode(email, code);
    if (!verifyResult.ok) return verifyResult;

    const identity = verifyResult.value;

    if (identity?.role === "assistant") {
      const result = await this.assistantRepo.findById(identity.id);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      await this.assistantRepo.updateLastLogin(assistant.id, new Date());
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }

    if (identity?.role === "student") {
      const result = await this.studentRepo.findByIdFull(identity.id);
      if (!result.ok) return result;
      const student = result.value;
      if (!student || !student.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = await this.buildStudentToken(student);
      return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName, email: student.email, createdAt: student.createdAt });
    }

    if (identity?.role === "super_admin") {
      const result = await this.superAdminRepo.findById(identity.id);
      if (!result.ok) return result;
      const sa = result.value;
      if (!sa || !sa.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const saToken = this.tokenService.generateToken(
        sa.id,
        sa.email,
        "super_admin",
        sa.firstName,
        sa.lastName,
        "institution",
        {
          universityId: null,
          universityShortName: null,
          universityName: null,
          facultyId: null,
          facultyShortName: null,
          facultyName: null,
          departmentId: null,
          chairId: null,
          facultyLogoUrl: null,
        },
      );
      return Ok({ token: saToken, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName });
    }

    if (identity?.role === "faculty_manager") {
      const result = await this.facultyManagerRepo.findById(identity.id);
      if (!result.ok) return result;
      const fm = result.value;
      if (!fm || !fm.isActive) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = await this.buildFacultyManagerToken(fm.id, fm.email, fm.firstName, fm.lastName, fm.facultyId);
      return Ok({ token, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName });
    }

    return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    if (role === "assistant") {
      const result = await this.assistantRepo.findById(userId);
      if (!result.ok) return result;
      const assistant = result.value;
      if (!assistant || !assistant.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
      const token = await this.buildAssistantToken(assistant);
      return Ok({ token, role: "assistant", firstName: assistant.firstName, lastName: assistant.lastName });
    }
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    const student = result.value;
    if (!student || !student.isActive) return Err("Korisnik nije aktivan", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const token = await this.buildStudentToken(student);
    return Ok({ token, role: "student", firstName: student.firstName, lastName: student.lastName });
  }
}
