import type { Result } from "@shared/result";
import type { TotpSetupResult } from "@Domain/services/auth/twofa/ITwoFactorService";
import type { AdminProfileDto, AdminTotpConfirmResult } from "@Domain/services/auth/IAuthService";

export interface IAdminAuthService {
  getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>>;
  initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>>;
}
