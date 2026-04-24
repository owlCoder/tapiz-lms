import type { Result } from "../../../core/Result";
import type { LoginResult } from "../../dto/auth/LoginResult";
import type { RegisterStudentDto } from "../../dto/auth/RegisterStudentDto";
import type { ChangePasswordDto } from "../../dto/auth/ChangePasswordDto";
import type { StudentProfileDto } from "../../dto/common/StudentProfileDto";
import { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";

export interface IAuthService {
  // ───── StudentAccountService ─────────────────────────────────────────────
  registerStudent(dto: RegisterStudentDto): Promise<Result<void>>;
  resetStudentPassword(studentId: number): Promise<Result<string>>;
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  deactivateStudent(studentId: number, password: string): Promise<Result<void>>;

  // ───── AssistantAccountService ───────────────────────────────────────────
  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>>;

  // ───── LoginService ──────────────────────────────────────────────────────
  login(email: string, password: string): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string): Promise<Result<LoginResult>>;
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>>;

  // ───── TwoFactorService ──────────────────────────────────────────────────
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>>;

  // ───── SeedService (optional / infrastructure) ───────────────────────────
  seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>>;

  // ───── Password reset ─────────────────────────────────────────────────────
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
}