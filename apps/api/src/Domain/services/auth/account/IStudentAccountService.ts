import { Result } from "../../../../core/Result";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { RegisterStudentDto } from "../../../../Domain/dto/auth/RegisterStudentDto";
import { StudentProfileDto } from "../../../../Domain/dto/common/StudentProfileDto";

export interface IStudentAccountService {
  register(dto: RegisterStudentDto): Promise<Result<void>>;
  resetPassword(studentId: number): Promise<Result<string>>;
  changePassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  deactivate(studentId: number, password: string): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
}