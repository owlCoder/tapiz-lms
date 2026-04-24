import { Result } from "../../../../core/Result";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { AssistantProfileDto } from "../../../../Domain/dto/common/AssistantProfileDto";

export interface IAssistantAccountService {
  changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  deactivate(assistantId: number, password: string): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
}