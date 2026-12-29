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
import { RefreshTokenService, type RefreshIdentity } from "./token/RefreshTokenService";
import { ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ActiveSessionDto } from "../../../Domain/dto/auth/ActiveSessionDto";
import jwt from "jsonwebtoken";
import { ANDROID_ADMIN_CLIENT, type SessionRefreshRole, type UserRole } from "../../../Domain/types";
import { JWT_EXPIRY, JWT_SECRET } from "../../../shared/config";

/** The web app keeps its access token in memory only, so it can be short-lived. */
const WEB_ACCESS_EXPIRY = "1h";
/** How long a staff browser may keep renewing after signing in. */
const STAFF_WEB_SESSION_MS = 8 * 60 * 60 * 1000;

interface SessionOptions {
  jti?: string;
  familyId?: string;
  familyCreatedAt?: Date;
  clientName?: string | null;
  allowStaffRefresh?: boolean;
  /** Signing in from the web app, whose refresh token goes into an httpOnly cookie. */
  web?: boolean;
}

/** Students and assistants always get a refresh session; staff only on the web app or Android admin. */
function canHoldRefreshSession(role: string | undefined, { allowStaffRefresh, web }: SessionOptions): role is SessionRefreshRole {
  if (role === "assistant" || role === "student") return true;
  if (role === "super_admin") return Boolean(allowStaffRefresh || web);
  return role === "faculty_manager" && Boolean(web);
}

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
  verifySessionPassword(userId: number, role: UserRole, password: string): Promise<Result<void>> {
    return this.loginService.verifySessionPassword(userId, role, password);
  }
  async login(email: string, password: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.login(email, password), { clientName, web, allowStaffRefresh: clientName === ANDROID_ADMIN_CLIENT });
  }
  async verify2FA(email: string, code: string, challengeToken: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.verify2FA(email, code, challengeToken), { clientName, web, allowStaffRefresh: clientName === ANDROID_ADMIN_CLIENT });
  }
  /** A session for a sign-in that did not go through a password here: QR code or first TOTP setup. */
  async openWebSession(result: LoginResult, clientName?: string | null): Promise<Result<LoginResult>> {
    return await this.withRefreshToken({ ok: true, value: result }, { clientName, web: true });
  }
  /** Sign-out: the refresh token is revoked together with the access tokens of its session. */
  async endSession(refreshToken: string): Promise<void> {
    await this.refreshTokenService.revoke(refreshToken);
  }
  async refreshToken(userId: number, role: SessionRefreshRole, sessionFamilyId?: string, clientName?: string | null): Promise<Result<LoginResult>> {
    return await this.withRefreshToken(await this.loginService.refreshToken(userId, role), { familyId: sessionFamilyId, clientName });
  }

  /**
   * Spends the presented refresh token and issues a replacement.
   *
   * A replayed token is reported as invalid to the client, exactly like a malformed one: the
   * caller learns nothing about whether the token was ever real. The consequential part is the
   * side effect inside `consume`, which revokes the whole family so the copy the attacker holds
   * stops working too.
   */
  async refreshSession(refreshToken: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>> {
    const verified = await this.refreshTokenService.consume(refreshToken);
    if (!verified.ok) return ErrCode(MessageCode.REFRESH_TOKEN_INVALID);
    const { role } = verified.identity;
    const staffBrowser = (role === "faculty_manager" || role === "super_admin") && verified.clientName !== ANDROID_ADMIN_CLIENT;
    if (staffBrowser && verified.familyCreatedAt && Date.now() - verified.familyCreatedAt.getTime() > STAFF_WEB_SESSION_MS) {
      // Ordinary expiry, not a refused credential: the browser is simply asked to sign in again.
      return ErrCode(MessageCode.REFRESH_TOKEN_REQUIRED);
    }
    // The replacement is issued under the successor id `consume` already reserved, so the spent
    // row's `replaced_by` points at a token that actually exists and the rotation chain can be
    // followed from any link.
    return this.withRefreshToken(
      await this.loginService.refreshToken(verified.identity.userId, verified.identity.role),
      // Staff can only hold this token because they signed in where one is issued to them.
      { jti: verified.successorJti, familyId: verified.familyId, familyCreatedAt: verified.familyCreatedAt, clientName: verified.clientName ?? clientName, allowStaffRefresh: true, web },
    );
  }

  private async withRefreshToken(
    result: Result<LoginResult>,
    options: SessionOptions = {},
  ): Promise<Result<LoginResult>> {
    if (!result.ok || !result.value.token) return result;
    const role = result.value.role;
    if (!canHoldRefreshSession(role, options)) return result;
    const { allowStaffRefresh: _allowStaffRefresh, web, ...issueOptions } = options;
    const issued = await this.refreshTokenService.issueForAccessToken(result.value.token, role, issueOptions);
    return {
      ok: true,
      value: {
        ...result.value,
        token: addSessionFamilyClaim(result.value.token, issued.familyId, web),
        refreshToken: issued.token,
      },
    };
  }

  async listActiveSessions(userId: number, role: SessionRefreshRole, currentFamilyId?: string): Promise<Result<ActiveSessionDto[]>> {
    return { ok: true, value: await this.refreshTokenService.listActiveSessions({ userId, role }, currentFamilyId) };
  }

  async revokeSession(userId: number, role: SessionRefreshRole, familyId: string): Promise<Result<void>> {
    const revoked = await this.refreshTokenService.revokeSession({ userId, role }, familyId);
    return revoked ? { ok: true, value: undefined } : ErrCode(MessageCode.INVALID_REQUEST);
  }

  async revokeOtherSessions(userId: number, role: SessionRefreshRole, currentFamilyId: string): Promise<Result<void>> {
    await this.refreshTokenService.revokeOtherSessions({ userId, role }, currentFamilyId);
    return { ok: true, value: undefined };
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
    const result = await this.studentAccountService.resetPasswordByFaculty(studentId, actorFacultyId);
    if (result.ok) await this.refreshTokenService.revokeAll({ userId: studentId, role: "student" });
    return result;
  }

  async changeStudentPassword(studentId: number, dto: ChangePasswordDto, currentFamilyId?: string): Promise<Result<void>> {
    const result = await this.studentAccountService.changePassword(studentId, dto);
    if (result.ok) await this.endSessionsAfterPasswordChange({ userId: studentId, role: "student" }, currentFamilyId);
    return result;
  }
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>> { return this.studentAccountService.getProfile(studentId); }
  updateStudentProfile(studentId: number, dto: UpdateStudentProfileDto): Promise<Result<void>> { return this.studentAccountService.updateProfile(studentId, dto); }
  deactivateStudent(studentId: number, password: string): Promise<Result<void>> { return this.studentAccountService.deactivate(studentId, password); }

  async changeAssistantPassword(assistantId: number, dto: ChangePasswordDto, currentFamilyId?: string): Promise<Result<void>> {
    const result = await this.assistantAccountService.changePassword(assistantId, dto);
    if (result.ok) await this.endSessionsAfterPasswordChange({ userId: assistantId, role: "assistant" }, currentFamilyId);
    return result;
  }
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>> { return this.assistantAccountService.getProfile(assistantId); }
  updateAssistantProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>> { return this.assistantAccountService.updateProfile(assistantId, dto); }
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>> { return this.assistantAccountService.deactivate(assistantId, password); }
  getAssistantEmailPreferences(assistantId: number) { return this.assistantAccountService.getEmailPreferences(assistantId); }
  updateAssistantEmailPreferences(assistantId: number, dto: Parameters<typeof this.assistantAccountService.updateEmailPreferences>[1]) { return this.assistantAccountService.updateEmailPreferences(assistantId, dto); }
  getAssistantSessionLock(assistantId: number) { return this.assistantAccountService.getSessionLock(assistantId); }
  updateAssistantSessionLock(assistantId: number, idleLockMinutes: number) { return this.assistantAccountService.updateSessionLock(assistantId, idleLockMinutes); }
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
    const student = await this.studentAccountService.confirmPasswordReset(token, newPassword);
    if (student.ok) {
      await this.refreshTokenService.revokeAll({ userId: student.value.userId, role: "student" });
      return { ok: true, value: undefined };
    }
    const assistant = await this.assistantAccountService.confirmPasswordReset(token, newPassword);
    if (!assistant.ok) return assistant;
    await this.refreshTokenService.revokeAll({ userId: assistant.value.userId, role: "assistant" });
    return { ok: true, value: undefined };
  }

  /** A new password signs out every other device; the one it was changed on stays in. */
  private async endSessionsAfterPasswordChange(identity: RefreshIdentity, currentFamilyId?: string): Promise<void> {
    if (currentFamilyId) await this.refreshTokenService.revokeOtherSessions(identity, currentFamilyId);
    else await this.refreshTokenService.revokeAll(identity);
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

function addSessionFamilyClaim(accessToken: string, familyId: string, web?: boolean): string {
  const decoded = jwt.decode(accessToken);
  if (!decoded || typeof decoded === "string") throw new Error("Unable to create a session-bound access token");
  const { iat: _iat, exp: _exp, nbf: _nbf, ...payload } = decoded;
  return jwt.sign(
    { ...payload, sessionFamilyId: familyId, ...(web ? { web: true } : {}) },
    JWT_SECRET,
    { expiresIn: (web ? WEB_ACCESS_EXPIRY : JWT_EXPIRY) as jwt.SignOptions["expiresIn"] },
  );
}
