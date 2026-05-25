import { eq } from "drizzle-orm";
import type { Db } from "@Infrastructure/db/index";
import { superAdmins } from "@Infrastructure/db/schema";
import type { SuperAdmin } from "@Domain/models/SuperAdmin";
import type { ISuperAdminRepository } from "@Domain/repositories/admin/ISuperAdminRepository";
import { ErrorCode, StatusByCode } from "@shared/errorCode";
import { Result, Ok, Err } from "@shared/result";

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

  async findByEmail(email: string): Promise<Result<SuperAdmin | null>> {
    try {
      const rows = await this.db.select().from(superAdmins).where(eq(superAdmins.email, email)).limit(1);
      return Ok(rows[0] ? rowToSuperAdmin(rows[0]) : null);
    } catch {
      return Err("Greška pri pretrazi super admina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<SuperAdmin | null>> {
    try {
      const rows = await this.db.select().from(superAdmins).where(eq(superAdmins.id, id)).limit(1);
      return Ok(rows[0] ? rowToSuperAdmin(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju super admina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAll(): Promise<Result<SuperAdmin[]>> {
    try {
      const rows = await this.db.select().from(superAdmins).orderBy(superAdmins.lastName);
      return Ok(rows.map(rowToSuperAdmin));
    } catch {
      return Err("Greška pri učitavanju super admina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    try {
      await this.db.update(superAdmins).set({ lastLoginAt }).where(eq(superAdmins.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju poslednje prijave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>> {
    try {
      await this.db.update(superAdmins).set({ totpSecret, totpRecoveryCodes }).where(eq(superAdmins.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju TOTP", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Pick<SuperAdmin, "firstName" | "lastName" | "isActive">>): Promise<Result<void>> {
    try {
      await this.db.update(superAdmins).set(data).where(eq(superAdmins.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju super admina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
