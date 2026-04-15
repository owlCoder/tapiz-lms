import { ITwoFaBaseService } from "../../Domain/services/twofa/ITwoFaBaseService";
import { Result, Err, Ok } from "../../core/Result";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { ITwoFaService } from "../../Domain/services/facades/ITwoFaService ";
import { generateCode } from "../../helpers/twofa/GenerateSixDigitCodeHelper";

export class TwoFaServiceFacade implements ITwoFaService {
  constructor(
    private readonly baseService: ITwoFaBaseService,
    private readonly emailService: { sendTwoFactorCode(email: string, code: string): Promise<void> }
  ) {}

  async sendVerificationCode(email: string): Promise<Result<void>> {
    // Clean old codes for this email
    await this.baseService.cleanOldCodes(email);

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    const saveResult = await this.baseService.saveCode(email, code, expiresAt);
    if (!saveResult.ok) return saveResult;

    // Send email (if email service is provided)
    if (this.emailService) {
      try {
        await this.emailService.sendTwoFactorCode(email, code);
      } catch {
        return Err("Greška pri slanju email-a", StatusByCode[ErrorCode.INTERNAL]);
      }
    }

    return Ok(undefined);
  }

  async verifyCode(email: string, code: string): Promise<Result<boolean>> {
    const validResult = await this.baseService.findValidCode(email, code);
    if (!validResult.ok) return validResult;
    const record = validResult.value;
    if (!record) return Ok(false);

    // Mark as used
    await this.baseService.markUsed(record.id);
    return Ok(true);
  }
}