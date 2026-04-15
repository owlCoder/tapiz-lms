import { Result } from "../../../../core/Result";
import { LoginResult } from "../../../../Domain/dto/auth/LoginResult";

export interface ITwoFactorService {
  sendCode(email: string): Promise<Result<void>>;
  verifyCode(email: string, code: string): Promise<Result<LoginResult | null>>;
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>>;
}