import { Result } from "../../../../shared/result";
import { ChangePasswordDto } from "../../../dto/auth/ChangePasswordDto";
import { UpdateAssistantProfileDto } from "../../../dto/auth/UpdateAssistantProfileDto";
import { AssistantProfileDto } from "../../../dto/common/AssistantProfileDto";

export interface AssistantEmailPreferencesDto {
  sessionSummaryEmailEnabled: boolean;
  weeklyDigestEmailEnabled: boolean;
}

export interface IAssistantAccountService {
  changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  updateProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>>;
  deactivate(assistantId: number, password: string): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>>;
  getEmailPreferences(assistantId: number): Promise<Result<AssistantEmailPreferencesDto>>;
  updateEmailPreferences(assistantId: number, dto: Partial<AssistantEmailPreferencesDto>): Promise<Result<void>>;
}
