import { StatusByCode, ErrorCode } from "../../../../core/ErrorCode";
import { Result, Err, Ok } from "../../../../core/Result";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import { ITwoFactorService, TwoFaIdentity } from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import { generateCode } from "../../../../helpers/twofa/GenerateSixDigitCodeHelper";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";

const TWO_FA_TTL = 15 * 60; // 15 minutes in seconds

/** Stored value shape: { code, id, role } */
interface TwoFaEntry {
  code: string;
  id: number;
  role: "assistant" | "student";
}

export class TwoFactorService implements ITwoFactorService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
  ) {}

  async sendCode(email: string, identity: TwoFaIdentity): Promise<Result<void>> {
    const code = generateCode();
    const entry: TwoFaEntry = { code, id: identity.id, role: identity.role };
    try {
      await getValkeyClient().setex(`2fa:${email}`, TWO_FA_TTL, JSON.stringify(entry));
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

  async verifyCode(email: string, code: string): Promise<Result<TwoFaIdentity | null>> {
    try {
      const raw = await getValkeyClient().get(`2fa:${email}`);
      if (!raw) return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);

      const entry: TwoFaEntry = JSON.parse(raw);
      if (entry.code !== code) return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);

      await getValkeyClient().del(`2fa:${email}`);
      // Return the identity so LoginService.verify2FA can skip the double-fetch
      return Ok({ id: entry.id, role: entry.role });
    } catch {
      return Err("Greška pri proveri 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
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
