import { Result } from "../../../../shared/result";
import { TwoFaIdentity } from "../../../types";

export type TwoFactorMethod = "email" | "totp";

export interface TotpSetupResult {
  otpauthUrl: string;
  secret: string;
  recoveryCodes: string[];
}

export interface ITwoFactorService {
  sendCode(email: string, identity: TwoFaIdentity): Promise<Result<string>>;
  /** Store identity in Valkey for TOTP users (no email sent). */
  storeIdentity(email: string, identity: TwoFaIdentity): Promise<Result<string>>;
  verifyCode(email: string, code: string, challengeToken: string): Promise<Result<TwoFaIdentity | null>>;
  toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean, method?: TwoFactorMethod): Promise<Result<void>>;
  get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<{ enabled: boolean; method: TwoFactorMethod }>>;
  initTotpSetup(userId: number, role: "assistant" | "student", appName?: string): Promise<Result<TotpSetupResult>>;
  confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>>;
  initAdminTotpSetup(userId: number, email: string, role?: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(userId: number, totpCode: string, role?: "super_admin" | "faculty_manager"): Promise<Result<{ hashedCodes: string[]; secret: string; plainCodes: string[] }>>;
}
