import type { IAuthService, AdminProfileDto, AdminTotpConfirmResult } from "../../../Domain/services/auth/IAuthService";
import type { ILoginService } from "../../../Domain/services/auth/ILoginService";
import type { RegisterStudentDto } from "../../../Domain/dto/auth/RegisterStudentDto";
import type { ChangePasswordDto } from "../../../Domain/dto/auth/ChangePasswordDto";
import type { UpdateAssistantProfileDto } from "../../../Domain/dto/auth/UpdateAssistantProfileDto";
import type { UpdateStudentProfileDto } from "../../../Domain/dto/auth/UpdateStudentProfileDto";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";
import type { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";
import type { StudentProfileDto } from "../../../Domain/dto/common/StudentProfileDto";
import type { Result } from "../../../shared/result";
import { Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import type { IAssistantAccountService } from "../../../Domain/services/auth/account/IAssistantAccountService";
import type { IStudentAccountService } from "../../../Domain/services/auth/account/IStudentAccountService";
import type { ITwoFactorService, TotpSetupResult, TwoFactorMethod } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { IAdminAuthService } from "./AdminAuthService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";

export class AuthService implements IAuthService {
  constructor(
    private readonly studentAccountService: IStudentAccountService,
    private readonly assistantAccountService: IAssistantAccountService,
    private readonly loginService: ILoginService,
    private readonly twoFactorService: ITwoFactorService,
    private readonly adminAuthService: IAdminAuthService,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  registerStudent(dto: RegisterStudentDto): Promise<Result<void>> { return this.studentAccountService.register(dto); }
  login(email: string, password: string): Promise<Result<LoginResult>> { return this.loginService.login(email, password); }
  verify2FA(email: string, code: string): Promise<Result<LoginResult>> { return this.loginService.verify2FA(email, code); }
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> { return this.loginService.refreshToken(userId, role); }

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

  async resetStudentPassword(studentId: number, assistantId: number): Promise<Result<{ temporaryPassword: string }>> {
    const accessResult = await this.subjectAssistantRepo.isAssistantOfStudent(assistantId, studentId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate dozvolu da resetujete lozinku ovom studentu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.studentAccountService.resetPassword(studentId);
  }

  approveStudent(studentId: number, actorFacultyId: number): Promise<Result<void>> {
    return this.studentAccountService.approveByFaculty(studentId, actorFacultyId);
  }
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>> { return this.studentAccountService.changePassword(studentId, dto); }
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>> { return this.studentAccountService.getProfile(studentId); }
  updateStudentProfile(studentId: number, dto: UpdateStudentProfileDto): Promise<Result<void>> { return this.studentAccountService.updateProfile(studentId, dto); }
  deactivateStudent(studentId: number, password: string): Promise<Result<void>> { return this.studentAccountService.deactivate(studentId, password); }

  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>> { return this.assistantAccountService.changePassword(assistantId, dto); }
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>> { return this.assistantAccountService.getProfile(assistantId); }
  updateAssistantProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>> { return this.assistantAccountService.updateProfile(assistantId, dto); }
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>> { return this.assistantAccountService.deactivate(assistantId, password); }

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

  getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>> {
    return this.adminAuthService.getAdminProfile(userId, role);
  }
  initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>> {
    return this.adminAuthService.initAdminTotpSetup(userId, role);
  }
  confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>> {
    return this.adminAuthService.confirmAdminTotpSetup(userId, role, totpCode);
  }
}
