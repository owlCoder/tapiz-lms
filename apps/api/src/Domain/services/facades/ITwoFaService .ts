import { Result } from "../../../core/Result";

export interface ITwoFaService {
  sendVerificationCode(email: string): Promise<Result<void>>;
  verifyCode(email: string, code: string): Promise<Result<boolean>>;
}