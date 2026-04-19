import { Result } from "../../../../core/Result";
import { TwoFaIdentity } from "../../twofa/ITwoFactorService";

export interface ITwoFactorService {
  /** Send a 2FA code to email, storing the resolved identity for use in verifyCode. */
  sendCode(email: string, identity: TwoFaIdentity): Promise<Result<void>>;
  verifyCode(email: string, code: string): Promise<Result<TwoFaIdentity | null>>;
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>>;
}