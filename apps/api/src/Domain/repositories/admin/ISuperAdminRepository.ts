import type { Result } from "../../../shared/result";
import type { SuperAdmin } from "../../models/SuperAdmin";

export interface ISuperAdminRepository {
  findByEmail(email: string): Promise<Result<SuperAdmin | null>>;
  findById(id: number): Promise<Result<SuperAdmin | null>>;
  findAll(): Promise<Result<SuperAdmin[]>>;
  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>>;
  updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>>;
  update(id: number, data: Partial<Pick<SuperAdmin, "firstName" | "lastName" | "isActive">>): Promise<Result<void>>;
}
