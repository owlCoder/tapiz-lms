import { eq } from "drizzle-orm";
import type { Db } from "../db/index";
import { superAdmins } from "../db/schema";
import type { SuperAdmin } from "../../Domain/models/SuperAdmin";
import type { ISuperAdminRepository } from "../../Domain/repositories/admin/ISuperAdminRepository";
import { MessageCode } from "../../shared/errorCode";
import { Result } from "../../shared/result";
import { repoTry } from "./repoTry";
import { hasUpdateValues } from "./shared/mysqlWrites";

function rowToSuperAdmin(row: typeof superAdmins.$inferSelect): SuperAdmin {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.passwordHash,
    firstName: row.firstName,
    lastName: row.lastName,
    twoFactorEnabled: row.twoFactorEnabled,
    twoFactorMethod: row.twoFactorMethod,
    totpSecret: row.totpSecret,
    totpRecoveryCodes: row.totpRecoveryCodes,
    lastLoginAt: row.lastLoginAt,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export class SuperAdminRepository implements ISuperAdminRepository {
  constructor(private readonly db: Db) {}

  findByEmail(email: string): Promise<Result<SuperAdmin | null>> {
    return repoTry("SuperAdminRepository.findByEmail", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(superAdmins).where(eq(superAdmins.email, email)).limit(1);
      return rows[0] ? rowToSuperAdmin(rows[0]) : null;
    });
  }

  findById(id: number): Promise<Result<SuperAdmin | null>> {
    return repoTry("SuperAdminRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(superAdmins).where(eq(superAdmins.id, id)).limit(1);
      return rows[0] ? rowToSuperAdmin(rows[0]) : null;
    });
  }

  findAll(): Promise<Result<SuperAdmin[]>> {
    return repoTry("SuperAdminRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(superAdmins).orderBy(superAdmins.lastName);
      return rows.map(rowToSuperAdmin);
    });
  }

  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    return repoTry("SuperAdminRepository.updateLastLogin", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(superAdmins).set({ lastLoginAt }).where(eq(superAdmins.id, id));
      return;
    });
  }

  updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>> {
    return repoTry("SuperAdminRepository.updateTotp", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(superAdmins).set({ totpSecret, totpRecoveryCodes }).where(eq(superAdmins.id, id));
      return;
    });
  }

  update(id: number, data: Partial<Pick<SuperAdmin, "firstName" | "lastName" | "isActive">>): Promise<Result<void>> {
    return repoTry("SuperAdminRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(data)) await this.db.update(superAdmins).set(data).where(eq(superAdmins.id, id));
      return;
    });
  }
}
