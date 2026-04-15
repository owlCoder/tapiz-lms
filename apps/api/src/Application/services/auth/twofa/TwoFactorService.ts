import { StatusByCode, ErrorCode } from "../../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../../core/Result";
import { LoginResult } from "../../../../Domain/dto/auth/LoginResult";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { ITwoFactorService } from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import { ITwoFaBaseService } from "../../../../Domain/services/twofa/ITwoFaBaseService";
import { generateCode } from "../../../../helpers/twofa/GenerateSixDigitCodeHelper";

export class TwoFactorService implements ITwoFactorService {
  constructor(
    private readonly twoFaBaseService: ITwoFaBaseService,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
  ) {}

  async sendCode(email: string): Promise<Result<void>> {
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await this.twoFaBaseService.cleanOldCodes(email);
    const saveResult = await this.twoFaBaseService.saveCode(email, code, expiresAt);
    if (!saveResult.ok) return saveResult;
    try {
      await this.emailService.send2FACode(email, code);
    } catch {
      // fire-and-forget
    }
    return Ok(undefined);
  }

  async verifyCode(email: string, code: string): Promise<Result<LoginResult | null>> {
    const codeResult = await this.twoFaBaseService.findValidCode(email, code);
    if (!codeResult.ok) return codeResult;
    if (!codeResult.value) return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
    await this.twoFaBaseService.markUsed(codeResult.value.id);
    return Ok(null); // caller will fetch user and generate token
  }

  async toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>> {
    if (role === "assistant") {
      const assistantResult = await this.assistantRepo.findById(userId);
      if (!assistantResult.ok) return assistantResult;
      const assistant = assistantResult.value;
      assistant.twoFactorEnabled = enabled;
      const updateResult = await this.assistantRepo.update(assistant);
      if (!updateResult.ok) return updateResult;
      return Ok(undefined);
    }
    const studentResult = await this.studentRepo.findByIdFull(userId);
    if (!studentResult.ok) return studentResult;
    const student = studentResult.value;
    student.twoFactorEnabled = enabled;
    const updateResult = await this.studentRepo.update(student);
    if (!updateResult.ok) return updateResult;
    return Ok(undefined);
  }

  async get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>> {
    if (role === "assistant") {
      const result = await this.assistantRepo.findById(userId);
      if (!result.ok) return result;
      return Ok(result.value.twoFactorEnabled);
    }
    const result = await this.studentRepo.findByIdFull(userId);
    if (!result.ok) return result;
    return Ok(result.value.twoFactorEnabled);
  }
}