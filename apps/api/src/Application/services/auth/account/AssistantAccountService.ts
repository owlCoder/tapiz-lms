import bcrypt from "bcryptjs";
import { Result, Err, Ok } from "../../../../core/Result";
import { StatusByCode, ErrorCode } from "../../../../core/ErrorCode";
import { ChangePasswordDto } from "../../../../Domain/dto/auth/ChangePasswordDto";
import { AssistantProfileDto } from "../../../../Domain/dto/common/AssistantProfileDto";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IAssistantAccountService } from "../../../../Domain/services/auth/account/IAssistantAccountService";

const SALT_ROUNDS = Math.max(12, parseInt(process.env.SALT_ROUNDS ?? "12"));

export class AssistantAccountService implements IAssistantAccountService {
  constructor(private readonly assistantRepo: IAssistantRepository) {}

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

  async deactivate(assistantId: number, password: string): Promise<Result<void>> {
    const result = await this.assistantRepo.findById(assistantId);
    if (!result.ok) return result;
    const match = await bcrypt.compare(password, result.value.passwordHash);
    if (!match) return Err("Pogrešna lozinka", StatusByCode[ErrorCode.UNAUTHORIZED]);
    return this.assistantRepo.deactivate(assistantId);
  }
}