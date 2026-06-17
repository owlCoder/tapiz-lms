import { eq, asc } from "drizzle-orm";
import type { Db } from "../db/index";
import { facultyManagers } from "../db/schema";
import type { FacultyManager } from "../../Domain/models/FacultyManager";
import type { IFacultyManagerRepository } from "../../Domain/repositories/admin/IFacultyManagerRepository";
import { ErrorCode, MessageCode, StatusByCode } from "../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../shared/result";

function rowToFM(row: typeof facultyManagers.$inferSelect): FacultyManager {
  return {
    id: row.id,
    facultyId: row.facultyId,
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

export class FacultyManagerRepository implements IFacultyManagerRepository {
  constructor(private readonly db: Db) {}

  async findByEmail(email: string): Promise<Result<FacultyManager | null>> {
    try {
      const rows = await this.db.select().from(facultyManagers).where(eq(facultyManagers.email, email)).limit(1);
      return Ok(rows[0] ? rowToFM(rows[0]) : null);
    } catch {
      return Err("Greška pri pretrazi menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<FacultyManager | null>> {
    try {
      const rows = await this.db.select().from(facultyManagers).where(eq(facultyManagers.id, id)).limit(1);
      return Ok(rows[0] ? rowToFM(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByFaculty(facultyId: number): Promise<Result<FacultyManager[]>> {
    try {
      const rows = await this.db.select().from(facultyManagers)
        .where(eq(facultyManagers.facultyId, facultyId))
        .orderBy(asc(facultyManagers.lastName));
      return Ok(rows.map(rowToFM));
    } catch {
      return Err("Greška pri učitavanju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAll(): Promise<Result<FacultyManager[]>> {
    try {
      const rows = await this.db.select().from(facultyManagers).orderBy(asc(facultyManagers.lastName));
      return Ok(rows.map(rowToFM));
    } catch {
      return Err("Greška pri učitavanju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<FacultyManager, "id" | "createdAt" | "lastLoginAt" | "totpSecret" | "totpRecoveryCodes">): Promise<Result<FacultyManager>> {
    try {
      const [row] = await this.db.insert(facultyManagers).values({
        facultyId: data.facultyId,
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        twoFactorEnabled: true,
        twoFactorMethod: "totp",
        isActive: data.isActive ?? true,
      }).returning();
      return Ok(rowToFM(row));
    } catch (e: unknown) {
      if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505") {
        return ErrCode(MessageCode.EMAIL_ALREADY_IN_USE);
      }
      return Err("Greška pri kreiranju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>> {
    try {
      await this.db.update(facultyManagers).set(data).where(eq(facultyManagers.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    try {
      await this.db.update(facultyManagers).set({ lastLoginAt }).where(eq(facultyManagers.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju poslednje prijave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>> {
    try {
      await this.db.update(facultyManagers).set({ totpSecret, totpRecoveryCodes }).where(eq(facultyManagers.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju TOTP", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updatePassword(id: number, passwordHash: string): Promise<Result<void>> {
    try {
      await this.db.update(facultyManagers).set({ passwordHash }).where(eq(facultyManagers.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri resetovanju lozinke", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(facultyManagers).where(eq(facultyManagers.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju menadžera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
