import type { TotpSetupResult } from "./ITwoFactorService";
import type { Result } from "../../../../shared/result";

export interface ITotpSetupService {
  initTotpSetup(userId: number, role: "assistant" | "student", appName?: string): Promise<Result<TotpSetupResult>>;
  initAdminTotpSetup(userId: number, email: string, role?: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(
    userId: number,
    totpCode: string,
    role?: "super_admin" | "faculty_manager",
  ): Promise<Result<{ hashedCodes: string[]; secret: string; plainCodes: string[] }>>;
  confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>>;
}
