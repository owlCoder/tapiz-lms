import { Result } from "../../../../core/Result";

/** Resolved user identity stored in Valkey alongside the 2FA code. */
export interface TwoFaIdentity {
  id: number;
  role: "assistant" | "student";
}

export interface ITwoFactorService {
  /** Send a 2FA code to email, storing the resolved identity for use in verifyCode. */
  sendCode(email: string, identity: TwoFaIdentity): Promise<Result<void>>;
  /** Verify the code and return the stored identity — no extra DB queries needed. */
  verifyCode(email: string, code: string): Promise<Result<TwoFaIdentity | null>>;
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<boolean>>;
}
