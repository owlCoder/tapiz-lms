import { IAuthService } from "../../Domain/services/facades/IAuthService";
import { ILoginService } from "../../Domain/services/auth/ILoginService";
import { RegisterStudentDto } from "../../Domain/dto/auth/RegisterStudentDto";
import { ChangePasswordDto } from "../../Domain/dto/auth/ChangePasswordDto";
import { LoginResult } from "../../Domain/dto/auth/LoginResult";
import { AssistantProfileDto } from "../../Domain/dto/common/AssistantProfileDto";
import { StudentProfileDto } from "../../Domain/dto/common/StudentProfileDto";
import { Result } from "../../shared/result";
import { IAssistantSeedService } from "../../Domain/services/auth/seed/IAssistantSeedService";
import { IAssistantAccountService } from "../../Domain/services/auth/account/IAssistantAccountService";
import { IStudentAccountService } from "../../Domain/services/auth/account/IStudentAccountService";
import { ITwoFactorService, TotpSetupResult, TwoFactorMethod } from "../../Domain/services/auth/twofa/ITwoFactorService";

export class AuthServiceFacade implements IAuthService {
  constructor(
    private readonly studentAccountService: IStudentAccountService,
    private readonly assistantAccountService: IAssistantAccountService,
    private readonly loginService: ILoginService,
    private readonly twoFactorService: ITwoFactorService,
    private readonly seedService: IAssistantSeedService,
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

  seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>> {
    return this.seedService.seedAssistant(email, password, firstName, lastName, secretKey);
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
}
