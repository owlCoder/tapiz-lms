import { Result } from "../../../../shared/result";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { AssistantProfileDto } from "../../../../Domain/dto/common/AssistantProfileDto";

export interface IAssistantAccountService {
  changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  updateProfile(assistantId: number, dto: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>>;
  deactivate(assistantId: number, password: string): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
}