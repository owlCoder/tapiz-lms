import type { Result } from "../../../shared/result";
import type { TwoFaIdentity } from "../../types";

/**
 * OCP / Strategy pattern — svaka rola implementira ovaj interfejs.
 * Dodavanje nove role zahteva samo novu klasu, bez izmene postojećeg koda.
 */
export interface IUserAuthStrategy {
  readonly role: TwoFaIdentity["role"];
  findById(id: number): Promise<Result<{ email: string; isActive: boolean; passwordHash: string; twoFactorEnabled?: boolean; twoFactorMethod?: string | null; totpSecret: string | null; totpRecoveryCodes: string | null } | null>>;
  updateLastLogin(id: number, date: Date): Promise<void>;
  buildToken(id: number): Promise<string>;
}
