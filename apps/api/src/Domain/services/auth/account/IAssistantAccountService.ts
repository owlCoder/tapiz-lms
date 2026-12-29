import { Result } from "../../../../shared/result";
import { ChangePasswordDto } from "../../../dto/auth/ChangePasswordDto";
import { UpdateAssistantProfileDto } from "../../../dto/auth/UpdateAssistantProfileDto";
import { AssistantProfileDto } from "../../../dto/common/AssistantProfileDto";

import { DigestCadence } from "../../../models/DigestCadence";

export interface AssistantEmailPreferencesDto {
  sessionSummaryEmailEnabled: boolean;
  /** @deprecated Superseded by `digestCadence` (#71); kept in sync by the service until it is dropped. */
  weeklyDigestEmailEnabled: boolean;
  digestCadence: DigestCadence;
}

/** Inactivity lock setting with the bounds the client must respect (Domain/models/IdleLock.ts). */
export interface AssistantSessionLockDto {
  idleLockMinutes: number;
  minMinutes: number;
  maxMinutes: number;
}

/** Students' only email preference today — no per-session summary mail exists for them. */
export interface StudentEmailPreferencesDto {
  digestCadence: DigestCadence;
}

export interface IAssistantAccountService {
  changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>>;
  getProfile(assistantId: number): Promise<Result<AssistantProfileDto>>;
  updateProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>>;
  deactivate(assistantId: number, password: string): Promise<Result<void>>;
  requestPasswordReset(email: string): Promise<Result<void>>;
  confirmPasswordReset(token: string, newPassword: string): Promise<Result<{ userId: number }>>;
  getEmailPreferences(assistantId: number): Promise<Result<AssistantEmailPreferencesDto>>;
  updateEmailPreferences(assistantId: number, dto: Partial<AssistantEmailPreferencesDto>): Promise<Result<void>>;
  getSessionLock(assistantId: number): Promise<Result<AssistantSessionLockDto>>;
  updateSessionLock(assistantId: number, idleLockMinutes: number): Promise<Result<void>>;
}
