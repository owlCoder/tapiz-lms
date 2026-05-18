import jwt from "jsonwebtoken";
import type { IAuthService, AdminProfileDto, AdminTotpConfirmResult } from "../../Domain/services/facades/IAuthService";
import type { ILoginService } from "../../Domain/services/auth/ILoginService";
import type { RegisterStudentDto } from "../../Domain/dto/auth/RegisterStudentDto";
import type { ChangePasswordDto } from "../../Domain/dto/auth/ChangePasswordDto";
import type { LoginResult } from "../../Domain/dto/auth/LoginResult";
import type { AssistantProfileDto } from "../../Domain/dto/common/AssistantProfileDto";
import type { StudentProfileDto } from "../../Domain/dto/common/StudentProfileDto";
import type { Result } from "../../shared/result";
import { Err, Ok } from "../../shared/result";
import { ErrorCode, StatusByCode } from "../../shared/errorCode";
import type { IAssistantAccountService } from "../../Domain/services/auth/account/IAssistantAccountService";
import type { IStudentAccountService } from "../../Domain/services/auth/account/IStudentAccountService";
import type { ITwoFactorService, TotpSetupResult, TwoFactorMethod } from "../../Domain/services/auth/twofa/ITwoFactorService";
import type { ISuperAdminRepository } from "../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../Domain/repositories/admin/IFacultyManagerRepository";
import type { IFacultyRepository } from "../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../Domain/repositories/institution/IUniversityRepository";

const JWT_SECRET = process.env.JWT_SECRET ?? "secret";

export class AuthServiceFacade implements IAuthService {
  constructor(
    private readonly studentAccountService: IStudentAccountService,
    private readonly assistantAccountService: IAssistantAccountService,
    private readonly loginService: ILoginService,
    private readonly twoFactorService: ITwoFactorService,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
    private readonly facultyRepo?: IFacultyRepository,
    private readonly universityRepo?: IUniversityRepository,
  ) {}

  registerStudent(dto: RegisterStudentDto): Promise<Result<void>> { return this.studentAccountService.register(dto); }
  login(email: string, password: string): Promise<Result<LoginResult>> { return this.loginService.login(email, password); }
  verify2FA(email: string, code: string): Promise<Result<LoginResult>> { return this.loginService.verify2FA(email, code); }

  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean, method?: TwoFactorMethod): Promise<Result<void>> {
    return this.twoFactorService.toggle2FA(userId, role, enabled, method);
  }
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<{ enabled: boolean; method: TwoFactorMethod }>> {
    return this.twoFactorService.get2FAStatus(userId, role);
  }
  initTotpSetup(userId: number, role: "assistant" | "student"): Promise<Result<TotpSetupResult>> {
    return this.twoFactorService.initTotpSetup(userId, role);
  }
  confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>> {
    return this.twoFactorService.confirmTotpSetup(userId, role, totpCode);
  }

  resetStudentPassword(studentId: number): Promise<Result<string>> { return this.studentAccountService.resetPassword(studentId); }
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>> { return this.studentAccountService.changePassword(studentId, dto); }
  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>> { return this.assistantAccountService.changePassword(assistantId, dto); }
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>> { return this.assistantAccountService.getProfile(assistantId); }
  updateAssistantProfile(assistantId: number, dto: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>> { return this.assistantAccountService.updateProfile(assistantId, dto); }
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>> { return this.assistantAccountService.deactivate(assistantId, password); }
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>> { return this.studentAccountService.getProfile(studentId); }
  updateStudentProfile(studentId: number, dto: { firstName?: string; lastName?: string; grupa?: number | null; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>> { return this.studentAccountService.updateProfile(studentId, dto); }
  deactivateStudent(studentId: number, password: string): Promise<Result<void>> { return this.studentAccountService.deactivate(studentId, password); }
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> { return this.loginService.refreshToken(userId, role); }

  async requestPasswordReset(email: string): Promise<Result<void>> {
    await Promise.all([
      this.studentAccountService.requestPasswordReset(email),
      this.assistantAccountService.requestPasswordReset(email),
    ]);
    return { ok: true, value: undefined };
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>> {
    const studentResult = await this.studentAccountService.confirmPasswordReset(token, newPassword);
    if (studentResult.ok) return studentResult;
    return this.assistantAccountService.confirmPasswordReset(token, newPassword);
  }

  async getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>> {
    if (role === "super_admin") {
      if (!this.superAdminRepo) return Err("Nije dostupno", 503);
      const result = await this.superAdminRepo.findById(userId);
      if (!result.ok) return result;
      if (!result.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
      return Ok(safe as AdminProfileDto);
    }
    if (!this.facultyManagerRepo) return Err("Nije dostupno", 503);
    const result = await this.facultyManagerRepo.findById(userId);
    if (!result.ok) return result;
    if (!result.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
    return Ok(safe as AdminProfileDto);
  }

  async initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>> {
    let email: string;
    if (role === "faculty_manager") {
      if (!this.facultyManagerRepo) return Err("Nije dostupno", 503);
      const fmResult = await this.facultyManagerRepo.findById(userId);
      if (!fmResult.ok || !fmResult.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = fmResult.value.email;
    } else {
      if (!this.superAdminRepo) return Err("Nije dostupno", 503);
      const saResult = await this.superAdminRepo.findById(userId);
      if (!saResult.ok || !saResult.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = saResult.value.email;
    }
    return this.twoFactorService.initAdminTotpSetup(userId, email);
  }

  async confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>> {
    const result = await this.twoFactorService.confirmAdminTotpSetup(userId, totpCode);
    if (!result.ok) return result;
    const { hashedCodes, secret, plainCodes } = result.value;

    if (role === "faculty_manager") {
      if (!this.facultyManagerRepo) return Err("Nije dostupno", 503);
      await this.facultyManagerRepo.updateTotp(userId, secret, JSON.stringify(hashedCodes));
      const fmResult = await this.facultyManagerRepo.findById(userId);
      if (!fmResult.ok || !fmResult.value) return Err("Menadžer nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const fm = fmResult.value;
      let fmPlan = "starter";
      let facShortName: string | null = null, facName: string | null = null;
      let univId: number | null = null, univShortName: string | null = null, univName: string | null = null;
      if (this.facultyRepo) {
        const fac = await this.facultyRepo.findById(fm.facultyId);
        if (fac.ok && fac.value) {
          facShortName = fac.value.shortName ?? null;
          facName = fac.value.name ?? null;
          univId = fac.value.universityId ?? null;
          if (fac.value.licenseActive && (!fac.value.licenseExpiresAt || fac.value.licenseExpiresAt > new Date())) {
            fmPlan = fac.value.plan ?? "starter";
          }
        }
        if (univId && this.universityRepo) {
          const univ = await this.universityRepo.findById(univId);
          if (univ.ok && univ.value) {
            univShortName = univ.value.shortName ?? null;
            univName = univ.value.name ?? null;
            if (fmPlan === "starter" && univ.value.licenseActive && (!univ.value.licenseExpiresAt || univ.value.licenseExpiresAt > new Date())) {
              fmPlan = univ.value.plan ?? "starter";
            }
          }
        }
      }
      const token = jwt.sign(
        { sub: fm.id, email: fm.email, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, plan: fmPlan, universityId: univId, universityShortName: univShortName, universityName: univName, facultyId: fm.facultyId, facultyShortName: facShortName, facultyName: facName, departmentId: null, chairId: null },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      return Ok({ token, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, recoveryCodes: plainCodes });
    }

    if (!this.superAdminRepo) return Err("Nije dostupno", 503);
    await this.superAdminRepo.updateTotp(userId, secret, JSON.stringify(hashedCodes));
    const saResult = await this.superAdminRepo.findById(userId);
    if (!saResult.ok || !saResult.value) return Err("Admin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const sa = saResult.value;
    const token = jwt.sign(
      { sub: sa.id, email: sa.email, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, plan: "institution", universityId: null, universityShortName: null, universityName: null, facultyId: null, facultyShortName: null, facultyName: null, departmentId: null, chairId: null },
      JWT_SECRET,
      { expiresIn: "8h" },
    );
    return Ok({ token, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, recoveryCodes: plainCodes });
  }
}
