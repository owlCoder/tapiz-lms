import bcrypt from "bcrypt";
import { Result, Ok, ErrCode } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { UpdateAssistantProfileDto } from "../../../../Domain/dto/auth/UpdateAssistantProfileDto";
import { AssistantProfileDto } from "../../../../Domain/dto/common/AssistantProfileDto";
import {
  AssistantEmailPreferencesUpdate,
  IAssistantRepository,
} from "../../../../Domain/repositories/assistant/IAssistantRepository";
import {
  AssistantEmailPreferencesDto,
  AssistantSessionLockDto,
  IAssistantAccountService,
} from "../../../../Domain/services/auth/account/IAssistantAccountService";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { runInBackground } from "../../../../Infrastructure/background/backgroundTask";
import { SALT_ROUNDS, PUBLIC_CLIENT_URL } from "../../../../shared/config";
import { IDLE_LOCK_MAX_MINUTES, IDLE_LOCK_MIN_MINUTES, isValidIdleLockMinutes } from "../../../../Domain/models/IdleLock";
import type { IFacultyRepository } from "../../../../Domain/repositories/institution/IFacultyRepository";

export class AssistantAccountService implements IAssistantAccountService {
  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
    private readonly facultyRepo?: IFacultyRepository,
  ) {}

  async changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>> {
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    const assistant = assistantResult.value;
    const match = await bcrypt.compare(dto.currentPassword, assistant.passwordHash);
    if (!match) return ErrCode(MessageCode.CURRENT_PASSWORD_INCORRECT);
    assistant.passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getProfile(assistantId: number): Promise<Result<AssistantProfileDto>> {
    const result = await this.assistantRepo.getProfile(assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
    return Ok(result.value);
  }

  async updateProfile(assistantId: number, dto: UpdateAssistantProfileDto): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    const assistant = result.value;
    if (dto.firstName?.trim()) assistant.firstName = dto.firstName.trim();
    if (dto.lastName?.trim()) assistant.lastName = dto.lastName.trim();
    if (dto.email?.trim()) {
      const existing = await this.assistantRepo.findByEmail(dto.email.trim());
      if (!existing.ok) return existing;
      if (existing.value && existing.value.id !== assistantId)
        return ErrCode(MessageCode.EMAIL_ALREADY_IN_USE);
      assistant.email = dto.email.trim();
    }
    // An administrator links an account to a faculty. A self-service move would put it in reach
    // of that faculty's staff, who can reset its password.
    if (dto.universityId !== undefined && dto.universityId !== assistant.universityId) return ErrCode(MessageCode.ACCESS_DENIED);
    if (dto.facultyId !== undefined && dto.facultyId !== assistant.facultyId) return ErrCode(MessageCode.ACCESS_DENIED);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getEmailPreferences(assistantId: number): Promise<Result<AssistantEmailPreferencesDto>> {
    const result = await this.assistantRepo.getEmailPreferences(assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
    return Ok(result.value);
  }

  /**
   * Keeps the deprecated `weeklyDigestEmailEnabled` boolean and the `digestCadence` field (#71) in
   * lockstep, so the two can never disagree while both columns exist.
   *
   * `digestCadence` wins when both are sent: it is the richer field, and an older client that only
   * knows the boolean will never send both. Writing the derived value in the same UPDATE means there
   * is no window where a reader of either column sees a stale answer.
   */
  async updateEmailPreferences(
    assistantId: number,
    dto: Partial<AssistantEmailPreferencesDto>,
  ): Promise<Result<void>> {
    const patch: AssistantEmailPreferencesUpdate = {};
    if (dto.sessionSummaryEmailEnabled !== undefined) {
      patch.sessionSummaryEmailEnabled = dto.sessionSummaryEmailEnabled;
    }

    if (dto.digestCadence !== undefined) {
      patch.digestCadence = dto.digestCadence;
      patch.weeklyDigestEmailEnabled = dto.digestCadence === "weekly";
    } else if (dto.weeklyDigestEmailEnabled !== undefined) {
      // Legacy path: a client that only knows the boolean. `true` means the weekly digest it was
      // asking for; `false` means off entirely, which is what unchecking that box always meant.
      patch.weeklyDigestEmailEnabled = dto.weeklyDigestEmailEnabled;
      patch.digestCadence = dto.weeklyDigestEmailEnabled ? "weekly" : "off";
    }

    if (Object.keys(patch).length === 0) return Ok(undefined);
    return this.assistantRepo.updateEmailPreferences(assistantId, patch);
  }

  async getSessionLock(assistantId: number): Promise<Result<AssistantSessionLockDto>> {
    const result = await this.assistantRepo.getIdleLockMinutes(assistantId);
    if (!result.ok) return result;
    if (result.value === null) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
    return Ok({ idleLockMinutes: result.value, minMinutes: IDLE_LOCK_MIN_MINUTES, maxMinutes: IDLE_LOCK_MAX_MINUTES });
  }

  async updateSessionLock(assistantId: number, idleLockMinutes: number): Promise<Result<void>> {
    if (!isValidIdleLockMinutes(idleLockMinutes)) return ErrCode(MessageCode.VALIDATION_ERROR);
    return this.assistantRepo.updateIdleLockMinutes(assistantId, idleLockMinutes);
  }

  async deactivate(assistantId: number, password: string): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    const match = await bcrypt.compare(password, result.value.passwordHash);
    if (!match) return ErrCode(MessageCode.INVALID_PASSWORD);
    return this.assistantRepo.deactivate(assistantId);
  }

  async requestPasswordReset(email: string): Promise<Result<void>> {
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    if (!assistantResult.value) return Ok(undefined); // silent
    const token = crypto.randomUUID();
    const valkey = getValkeyClient();
    await valkey.setex(`pwd-reset:${token}`, 1800, JSON.stringify({ email, role: "assistant" }));
    const resetLink = `${PUBLIC_CLIENT_URL}/reset-password?token=${token}`;
    const facultyId = assistantResult.value.facultyId;
    const logoUrl = facultyId != null && this.facultyRepo
      ? await this.facultyRepo.findById(facultyId).then((r) => (r.ok ? r.value?.logoUrl ?? null : null)).catch(() => null)
      : null;
    // Non-blocking: mail-api can take up to 15s; waitUntil keeps the Vercel
    // invocation alive after the response so the send still completes.
    runInBackground("password-reset-email", this.emailService.sendPasswordResetLink(email, resetLink, logoUrl));
    return Ok(undefined);
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<Result<{ userId: number }>> {
    const valkey = getValkeyClient();
    const raw = await valkey.get(`pwd-reset:${token}`);
    if (!raw) return ErrCode(MessageCode.INVALID_TOKEN);
    let email: string;
    let role: string;
    try {
      ({ email, role } = JSON.parse(raw) as { email: string; role: string });
    } catch {
      return ErrCode(MessageCode.INVALID_TOKEN);
    }
    // Check role BEFORE deleting — if this token belongs to another role,
    // return silently so the facade can pass it to the correct service.
    if (role !== "assistant") return ErrCode(MessageCode.INVALID_TOKEN_FOR_ACCOUNT);
    // Only delete once we know this service owns the token.
    await valkey.del(`pwd-reset:${token}`);
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    if (!assistantResult.value) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
    const assistant = assistantResult.value;
    assistant.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok({ userId: assistant.id });
  }
}
