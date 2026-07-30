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
import type { IAssistantAccountService } from "../../../Domain/services/auth/account/IAssistantAccountService";
import type { IStudentAccountService } from "../../../Domain/services/auth/account/IStudentAccountService";
import type { ITwoFactorService, TotpSetupResult, TwoFactorMethod } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { IAdminAuthService } from "./AdminAuthService";
import { RefreshTokenService } from "./token/RefreshTokenService";
import { ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class AuthService implements IAuthService {
  constructor(
    private readonly studentAccountService: IStudentAccountService,
    private readonly assistantAccountService: IAssistantAccountService,
    private readonly loginService: ILoginService,
    private readonly twoFactorService: ITwoFactorService,
    private readonly adminAuthService: IAdminAuthService,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  registerStudent(dto: RegisterStudentDto): Promise<Result<void>> { return this.studentAccountService.register(dto); }
  async login(email: string, password: string): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.login(email, password));
  }
  async verify2FA(email: string, code: string): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.verify2FA(email, code));
  }
  async refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.refreshToken(userId, role));
  }

  /**
   * Spends the presented refresh token and issues a replacement.
   *
   * A replayed token is reported as invalid to the client, exactly like a malformed one: the
   * caller learns nothing about whether the token was ever real. The consequential part is the
   * side effect inside `consume`, which revokes the whole family so the copy the attacker holds
   * stops working too.
   */
  async refreshSession(refreshToken: string): Promise<Result<LoginResult>> {
    const verified = await this.refreshTokenService.consume(refreshToken);
    if (!verified.ok) return ErrCode(MessageCode.REFRESH_TOKEN_INVALID);
    // The replacement is issued under the successor id `consume` already reserved, so the spent
    // row's `replaced_by` points at a token that actually exists and the rotation chain can be
    // followed from any link.
    return this.withRefreshToken(
      await this.loginService.refreshToken(verified.identity.userId, verified.identity.role),
      verified.successorJti,
    );
  }

  private async withRefreshToken(
    result: Result<LoginResult>,
    successorJti?: string,
  ): Promise<Result<LoginResult>> {
    if (!result.ok || !result.value.token) return result;
    const role = result.value.role;
    if (role !== "assistant" && role !== "student") return result;
    return {
      ok: true,
      value: {
        ...result.value,
        refreshToken: await this.refreshTokenService.issueForAccessToken(
          result.value.token,
          role,
          // Absent on login and on the access-token path: those start a chain rather than
          // continuing one, so they mint a fresh id.
          successorJti,
        ),
      },
    };
  }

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

  async resetStudentPassword(studentId: number, actorFacultyId: number): Promise<Result<{ temporaryPassword: string }>> {
    return this.studentAccountService.resetPasswordByFaculty(studentId, actorFacultyId);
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
  getAssistantEmailPreferences(assistantId: number) { return this.assistantAccountService.getEmailPreferences(assistantId); }
  updateAssistantEmailPreferences(assistantId: number, dto: Parameters<typeof this.assistantAccountService.updateEmailPreferences>[1]) { return this.assistantAccountService.updateEmailPreferences(assistantId, dto); }
  getStudentEmailPreferences(studentId: number) { return this.studentAccountService.getEmailPreferences(studentId); }
  updateStudentEmailPreferences(studentId: number, dto: Parameters<typeof this.studentAccountService.updateEmailPreferences>[1]) { return this.studentAccountService.updateEmailPreferences(studentId, dto); }

  async requestPasswordReset(email: string): Promise<Result<void>> {
    // Unknown emails already resolve to Ok inside each service (anti-enumeration);
    // an Err here is a real infrastructure failure and must not look like success.
    const [studentResult, assistantResult] = await Promise.all([
      this.studentAccountService.requestPasswordReset(email),
      this.assistantAccountService.requestPasswordReset(email),
    ]);
    if (!studentResult.ok) return studentResult;
    if (!assistantResult.ok) return assistantResult;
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
