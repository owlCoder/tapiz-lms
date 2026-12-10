import { isDuplicateKeyError } from "../../shared/databaseErrors";
import { hasUpdateValues, insertAndReturn } from "./shared/mysqlWrites";
import { eq, asc } from "drizzle-orm";
import type { Db } from "../db/index";
import { facultyManagers } from "../db/schema";
import type { FacultyManager } from "../../Domain/models/FacultyManager";
import type { IFacultyManagerRepository } from "../../Domain/repositories/admin/IFacultyManagerRepository";
import { MessageCode } from "../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../shared/result";
import { repoTry } from "./repoTry";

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

  findByEmail(email: string): Promise<Result<FacultyManager | null>> {
    return repoTry("FacultyManagerRepository.findByEmail", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(facultyManagers).where(eq(facultyManagers.email, email)).limit(1);
      return rows[0] ? rowToFM(rows[0]) : null;
    });
  }

  findById(id: number): Promise<Result<FacultyManager | null>> {
    return repoTry("FacultyManagerRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(facultyManagers).where(eq(facultyManagers.id, id)).limit(1);
      return rows[0] ? rowToFM(rows[0]) : null;
    });
  }

  findByFaculty(facultyId: number): Promise<Result<FacultyManager[]>> {
    return repoTry("FacultyManagerRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(facultyManagers)
        .where(eq(facultyManagers.facultyId, facultyId))
        .orderBy(asc(facultyManagers.lastName));
      return rows.map(rowToFM);
    });
  }

  findAll(): Promise<Result<FacultyManager[]>> {
    return repoTry("FacultyManagerRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(facultyManagers).orderBy(asc(facultyManagers.lastName));
      return rows.map(rowToFM);
    });
  }

  async create(data: Omit<FacultyManager, "id" | "createdAt" | "lastLoginAt" | "totpSecret" | "totpRecoveryCodes">): Promise<Result<FacultyManager>> {
    try {
      const row = await insertAndReturn(this.db, facultyManagers, {
        facultyId: data.facultyId,
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        twoFactorEnabled: true,
        twoFactorMethod: "totp",
        isActive: data.isActive ?? true,
      });
      return Ok(rowToFM(row));
    } catch (e: unknown) {
      if (isDuplicateKeyError(e)) {
        return ErrCode(MessageCode.EMAIL_ALREADY_IN_USE);
      }
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }

  update(id: number, data: Partial<Pick<FacultyManager, "firstName" | "lastName" | "email" | "isActive">>): Promise<Result<void>> {
    return repoTry("FacultyManagerRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      if (hasUpdateValues(data)) await this.db.update(facultyManagers).set(data).where(eq(facultyManagers.id, id));
      return;
    });
  }

  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>> {
    return repoTry("FacultyManagerRepository.updateLastLogin", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(facultyManagers).set({ lastLoginAt }).where(eq(facultyManagers.id, id));
      return;
    });
  }

  updateTotp(id: number, totpSecret: string, totpRecoveryCodes: string): Promise<Result<void>> {
    return repoTry("FacultyManagerRepository.updateTotp", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(facultyManagers).set({ totpSecret, totpRecoveryCodes }).where(eq(facultyManagers.id, id));
      return;
    });
  }

  updatePassword(id: number, passwordHash: string): Promise<Result<void>> {
    return repoTry("FacultyManagerRepository.updatePassword", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.update(facultyManagers).set({ passwordHash }).where(eq(facultyManagers.id, id));
      return;
    });
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("FacultyManagerRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(facultyManagers).where(eq(facultyManagers.id, id));
      return;
    });
  }
}
