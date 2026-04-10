import type { Result } from "../../core/Result";
import type { LoginResult } from "../dto/LoginResult";
import type { RegisterStudentDto } from "../dto/RegisterStudentDto";
import type { ChangePasswordDto } from "../dto/ChangePasswordDto";
import type { StudentProfileDto } from "../dto/StudentProfileDto";
import { AssistantProfileDto } from "../dto/AssistantProfileDto";

export interface IAuthService {
  registerStudent(dto: RegisterStudentDto): Promise<Result<void>>;
  login(email: string, password: string): Promise<Result<LoginResult>>;
  verify2FA(email: string, code: string): Promise<Result<LoginResult>>;
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>>;
  seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>>;
  resetStudentPassword(studentId: number): Promise<Result<string>>;
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getAssistantProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  deactivateAssistant(assistantId: number, password: string): Promise<Result<void>>;
  getStudentProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  deactivateStudent(studentId: number, password: string): Promise<Result<void>>;
  refreshToken(userId: number, role: "assistant" | "student"): Promise<Result<LoginResult>>;
}
