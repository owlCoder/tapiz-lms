import { StatusByCode, ErrorCode } from "../../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../../core/Result";
import { LoginResult } from "../../../../Domain/dto/auth/LoginResult";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { ITwoFactorService } from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import { generateCode } from "../../../../helpers/twofa/GenerateSixDigitCodeHelper";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";

const TWO_FA_TTL = 15 * 60; // 15 minutes in seconds

export class TwoFactorService implements ITwoFactorService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
  ) {}

  async sendCode(email: string): Promise<Result<void>> {
    const code = generateCode();
    try {
      await getValkeyClient().setex(`2fa:${email}`, TWO_FA_TTL, code);
    } catch {
      return Err("Greška pri čuvanju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
    try {
      await this.emailService.send2FACode(email, code);
    } catch {
      // fire-and-forget — email failure doesn't block the response
    }
    return Ok(undefined);
  }

  async verifyCode(email: string, code: string): Promise<Result<LoginResult | null>> {
    try {
      const stored = await getValkeyClient().get(`2fa:${email}`);
      if (!stored || stored !== code) {
        return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
      }
      await getValkeyClient().del(`2fa:${email}`);
    } catch {
      return Err("Greška pri proveri 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
    return Ok(null); // caller fetches user and generates token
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