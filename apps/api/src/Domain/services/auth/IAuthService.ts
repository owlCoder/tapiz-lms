import type { Result } from "@shared/result";
import type { LoginResult } from "@Domain/dto/auth/LoginResult";
import type { RegisterStudentDto } from "@Domain/dto/auth/RegisterStudentDto";
import type { ChangePasswordDto } from "@Domain/dto/auth/ChangePasswordDto";
import type { StudentProfileDto } from "@Domain/dto/common/StudentProfileDto";
import type { AssistantProfileDto } from "@Domain/dto/common/AssistantProfileDto";
import type { TotpSetupResult, TwoFactorMethod } from "@Domain/services/auth/twofa/ITwoFactorService";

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
  resetStudentPassword(studentId: number): Promise<Result<string>>;
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  updateStudentProfile(studentId: number, dto: { firstName?: string; lastName?: string; grupa?: number | null; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>>;
  deactivateStudent(studentId: number, password: string): Promise<Result<void>>;

  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  updateAssistantProfile(assistantId: number, dto: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>>;
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>>;

  login(email: string, password: string): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string): Promise<Result<LoginResult>>;
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>>;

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
