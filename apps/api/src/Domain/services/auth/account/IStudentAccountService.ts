import { Result } from "../../../../shared/result";
import { ChangePasswordDto } from "../../../dto/auth/ChangePasswordDto";
import { RegisterStudentDto } from "../../../dto/auth/RegisterStudentDto";
import { UpdateStudentProfileDto } from "../../../dto/auth/UpdateStudentProfileDto";
import { StudentProfileDto } from "../../../dto/common/StudentProfileDto";
import { StudentEmailPreferencesDto } from "./IAssistantAccountService";

export interface IStudentAccountService {
  register(dto: RegisterStudentDto): Promise<Result<void>>;
  resetPassword(studentId: number): Promise<Result<{ temporaryPassword: string }>>;
  resetPasswordByFaculty(studentId: number, actorFacultyId: number): Promise<Result<{ temporaryPassword: string }>>;
  changePassword(studentId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(studentId: number): Promise<Result<StudentProfileDto>>;
  updateProfile(studentId: number, dto: UpdateStudentProfileDto): Promise<Result<void>>;
  deactivate(studentId: number, password: string): Promise<Result<void>>;
  approveByFaculty(studentId: number, actorFacultyId: number): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
  getEmailPreferences(studentId: number): Promise<Result<StudentEmailPreferencesDto>>;
  updateEmailPreferences(studentId: number, dto: Partial<StudentEmailPreferencesDto>): Promise<Result<void>>;
}
