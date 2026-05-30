import type { Result } from "../../../shared/result";
import type { TotpSetupResult } from "./twofa/ITwoFactorService";
import type { AdminProfileDto, AdminTotpConfirmResult } from "./IAuthService";

export interface IAdminAuthService {
  getAdminProfile(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<AdminProfileDto>>;
  initAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager"): Promise<Result<TotpSetupResult>>;
  confirmAdminTotpSetup(userId: number, role: "super_admin" | "faculty_manager", totpCode: string): Promise<Result<AdminTotpConfirmResult>>;
}
