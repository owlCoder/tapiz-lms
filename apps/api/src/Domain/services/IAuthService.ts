import type { Result } from "../../core/Result";
import type { LoginResult } from "../dto/LoginResult";
import type { RegisterStudentDto } from "../dto/RegisterStudentDto";
import type { ChangePasswordDto } from "../dto/ChangePasswordDto";

export interface IAuthService {
  registerStudent(dto: RegisterStudentDto): Promise<Result<void>>;
  login(email: string, password: string): Promise<Result<LoginResult>>;
  seedAssistant(email: string, password: string, firstName: string, lastName: string, secretKey: string): Promise<Result<void>>;
  resetStudentPassword(studentId: number): Promise<Result<string>>;
  changeStudentPassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  changeAssistantPassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
}
