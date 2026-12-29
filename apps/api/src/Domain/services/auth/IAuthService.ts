import type { SessionRefreshRole, UserRole } from "../../types";
import type { Result } from "../../../shared/result";
import type { LoginResult } from "../../dto/auth/LoginResult";
import type { RegisterStudentDto } from "../../dto/auth/RegisterStudentDto";
import type { ChangePasswordDto } from "../../dto/auth/ChangePasswordDto";
import type { UpdateStudentProfileDto } from "../../dto/auth/UpdateStudentProfileDto";
import type { UpdateAssistantProfileDto } from "../../dto/auth/UpdateAssistantProfileDto";
import type { StudentProfileDto } from "../../dto/common/StudentProfileDto";
import type { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";
import type { AssistantEmailPreferencesDto, AssistantSessionLockDto, StudentEmailPreferencesDto } from "./account/IAssistantAccountService";
import type { TotpSetupResult, TwoFactorMethod } from "./twofa/ITwoFactorService";
import type { ActiveSessionDto } from "../../dto/auth/ActiveSessionDto";

export interface AdminProfileDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  [key: string]: unknown;
}

export interface AdminTotpConfirmResult {
  token: string;
  role: "super_admin" | "faculty_manager";
  firstName: string;
  lastName: string;
  recoveryCodes: string[];
}

export interface IAuthService {
  registerStudent(dto: RegisterStudentDto): Promise<Result<void>>;
  resetStudentPassword(studentId: number, actorFacultyId: number): Promise<Result<{ temporaryPassword: string }>>;
  changeStudentPassword(studentId: number, dto: ChangePasswordDto, currentFamilyId?: string): Promise<Result<void>>;
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  updateStudentProfile(studentId: number, dto: UpdateStudentProfileDto): Promise<Result<void>>;
  deactivateStudent(studentId: number, password: string): Promise<Result<void>>;

  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto, currentFamilyId?: string): Promise<Result<void>>;
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  updateAssistantProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>>;
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>>;
  getAssistantEmailPreferences(assistantId: number): Promise<Result<AssistantEmailPreferencesDto>>;
  updateAssistantEmailPreferences(assistantId: number, dto: Partial<AssistantEmailPreferencesDto>): Promise<Result<void>>;
  getAssistantSessionLock(assistantId: number): Promise<Result<AssistantSessionLockDto>>;
  updateAssistantSessionLock(assistantId: number, idleLockMinutes: number): Promise<Result<void>>;
  getStudentEmailPreferences(studentId: number): Promise<Result<StudentEmailPreferencesDto>>;
  updateStudentEmailPreferences(studentId: number, dto: Partial<StudentEmailPreferencesDto>): Promise<Result<void>>;

  verifySessionPassword(userId: number, role: UserRole, password: string): Promise<Result<void>>;
  login(email: string, password: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string, challengeToken: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>>;
  openWebSession(result: LoginResult, clientName?: string | null): Promise<Result<LoginResult>>;
  endSession(refreshToken: string): Promise<void>;
  refreshToken(userId: number, role: SessionRefreshRole, sessionFamilyId?: string, clientName?: string | null): Promise<Result<LoginResult>>;
  refreshSession(refreshToken: string, clientName?: string | null, web?: boolean): Promise<Result<LoginResult>>;
  listActiveSessions(userId: number, role: SessionRefreshRole, currentFamilyId?: string): Promise<Result<ActiveSessionDto[]>>;
  revokeSession(userId: number, role: SessionRefreshRole, familyId: string): Promise<Result<void>>;
  revokeOtherSessions(userId: number, role: SessionRefreshRole, currentFamilyId: string): Promise<Result<void>>;

  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean, method?: TwoFactorMethod): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<{ enabled: boolean; method: TwoFactorMethod }>>;
  initTotpSetup(userId: number, role: "assistant" | "student"): Promise<Result<TotpSetupResult>>;
  confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>>;

  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;

  getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>>;
  initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>>;
}
