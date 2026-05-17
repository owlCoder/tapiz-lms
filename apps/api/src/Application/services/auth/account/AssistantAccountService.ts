import bcrypt from "bcryptjs";
import { Result, Err, Ok } from "../../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { AssistantProfileDto } from "../../../../Domain/dto/common/AssistantProfileDto";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IAssistantAccountService } from "../../../../Domain/services/auth/account/IAssistantAccountService";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";

const SALT_ROUNDS = Math.max(12, parseInt(process.env.SALT_ROUNDS ?? "12"));

export class AssistantAccountService implements IAssistantAccountService {
  constructor(
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
  ) {}

  async changePassword(assistantId: number, dto: ChangePasswordDto): Promise<Result<void>> {
    if (dto.newPassword.length < 6)
      return Err("Nova lozinka mora imati najmanje 6 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    const assistant = assistantResult.value;
    const match = await bcrypt.compare(dto.currentPassword, assistant.passwordHash);
    if (!match) return Err("Trenutna lozinka nije ispravna", StatusByCode[ErrorCode.VALIDATION]);
    assistant.passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async getProfile(assistantId: number): Promise<Result<AssistantProfileDto>> {
    const result = await this.assistantRepo.getProfile(assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async updateProfile(assistantId: number, dto: { firstName?: string; lastName?: string; email?: string; universityId?: number | null; facultyId?: number | null }): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    const assistant = result.value;
    if (dto.firstName?.trim()) assistant.firstName = dto.firstName.trim();
    if (dto.lastName?.trim()) assistant.lastName = dto.lastName.trim();
    if (dto.email?.trim()) {
      const existing = await this.assistantRepo.findByEmail(dto.email.trim());
      if (!existing.ok) return existing;
      if (existing.value && existing.value.id !== assistantId)
        return Err("Email je već u upotrebi", StatusByCode[ErrorCode.CONFLICT]);
      assistant.email = dto.email.trim();
    }
    if (dto.universityId !== undefined) assistant.universityId = dto.universityId;
    if (dto.facultyId !== undefined) assistant.facultyId = dto.facultyId;
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async deactivate(assistantId: number, password: string): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    const match = await bcrypt.compare(password, result.value.passwordHash);
    if (!match) return Err("Pogrešna lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    return this.assistantRepo.deactivate(assistantId);
  }

  async requestPasswordReset(email: string): Promise<Result<void>> {
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    if (!assistantResult.value) return Ok(undefined); // silent
    const token = crypto.randomUUID();
    const valkey = getValkeyClient();
    await valkey.setex(`pwd-reset:${token}`, 1800, JSON.stringify({ email, role: "assistant" }));
    const resetLink = `${process.env.CLIENT_URL ?? ""}/reset-password?token=${token}`;
    await this.emailService.sendPasswordResetLink(email, resetLink);
    return Ok(undefined);
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<Result<void>> {
    if (newPassword.length < 6)
      return Err("Nova lozinka mora imati najmanje 6 karaktera", StatusByCode[ErrorCode.VALIDATION]);
    const valkey = getValkeyClient();
    const raw = await valkey.get(`pwd-reset:${token}`);
    if (!raw) return Err("Token je nevažeći ili je istekao", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const { email, role } = JSON.parse(raw) as { email: string; role: string };
    // Check role BEFORE deleting — if this token belongs to another role,
    // return silently so the facade can pass it to the correct service.
    if (role !== "assistant") return Err("Token nije validan za ovaj nalog", StatusByCode[ErrorCode.UNAUTHORIZED]);
    // Only delete once we know this service owns the token.
    await valkey.del(`pwd-reset:${token}`);
    const assistantResult = await this.assistantRepo.findByEmail(email);
    if (!assistantResult.ok) return assistantResult;
    if (!assistantResult.value) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const assistant = assistantResult.value;
    assistant.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    const updateResult = await this.assistantRepo.update(assistant);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }
}