import { and, desc, eq, gte, ilike, isNull, lte, or } from "drizzle-orm";
import type { Db } from "../../db/index";
import { licenses, faculties, universities } from "../../db/schema";
import type { License, LicenseBoundType, LicenseStatus } from "../../../Domain/models/License";
import type { ILicenseRepository, CreateLicenseData } from "../../../Domain/repositories/license/ILicenseRepository";
import type { LicenseListQueryDto } from "../../../Domain/dto/license/licenseDtos";
import { Err, Ok, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { isPlanType } from "../../../Domain/types";

function rowToLicense(row: typeof licenses.$inferSelect, boundName: string | null = null): License {
  return {
    id: row.id,
    key: row.key,
    plan: isPlanType(row.plan) ? row.plan : "starter",
    status: row.status as License["status"],
    maxSubjects: row.maxSubjects ?? null,
    maxStorageBytes: row.maxStorageBytes ?? null,
    boundType: row.boundType as License["boundType"],
    boundId: row.boundId ?? null,
    boundName,
    issuedToEmail: row.issuedToEmail ?? null,
    notes: row.notes ?? null,
    discountNote: row.discountNote ?? null,
    isTrial: row.isTrial,
    trialDays: row.trialDays ?? null,
    issuedBy: row.issuedBy ?? null,
    issuedAt: row.issuedAt,
    activatedAt: row.activatedAt ?? null,
    expiresAt: row.expiresAt ?? null,
    lastReminderSentAt: row.lastReminderSentAt ?? null,
    revokedAt: row.revokedAt ?? null,
    revokedReason: row.revokedReason ?? null,
    supersedesLicenseId: row.supersedesLicenseId ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class LicenseRepository implements ILicenseRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async list(query: LicenseListQueryDto = {}): Promise<Result<License[]>> {
    try {
      const filters = [];
      if (query.status) filters.push(eq(licenses.status, query.status));
      if (query.plan) filters.push(eq(licenses.plan, query.plan));
      if (typeof query.isTrial === "boolean") filters.push(eq(licenses.isTrial, query.isTrial));
      if (query.search) {
        const pattern = `%${query.search}%`;
        filters.push(or(ilike(licenses.key, pattern), ilike(licenses.issuedToEmail, pattern), ilike(licenses.discountNote, pattern))!);
      }
      // LEFT JOIN na obe institucije; ime se bira po boundType. Jedan upit
      // (bez N+1) — licenca → naziv fakulteta/univerziteta za prikaz u listi.
      const rows = await this.db.select({
        license: licenses,
        facultyName: faculties.name,
        universityName: universities.name,
      }).from(licenses)
        .leftJoin(faculties, and(eq(licenses.boundType, "faculty"), eq(licenses.boundId, faculties.id)))
        .leftJoin(universities, and(eq(licenses.boundType, "university"), eq(licenses.boundId, universities.id)))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(licenses.createdAt))
        .limit(500);
      return Ok(rows.map((r) => rowToLicense(
        r.license,
        r.license.boundType === "faculty" ? r.facultyName : r.license.boundType === "university" ? r.universityName : null,
      )));
    } catch (err) {
      this.logger.error("Greška pri učitavanju licenci", err);
      return Err("Greška pri učitavanju licenci", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<License | null>> {
    try {
      const rows = await this.db.select().from(licenses).where(eq(licenses.id, id)).limit(1);
      return Ok(rows[0] ? rowToLicense(rows[0]) : null);
    } catch (err) {
      this.logger.error("Greška pri učitavanju licence", err);
      return Err("Greška pri učitavanju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByKey(key: string): Promise<Result<License | null>> {
    try {
      const rows = await this.db.select().from(licenses).where(eq(licenses.key, key)).limit(1);
      return Ok(rows[0] ? rowToLicense(rows[0]) : null);
    } catch (err) {
      this.logger.error("Greška pri učitavanju licence", err);
      return Err("Greška pri učitavanju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findActiveForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<License[]>> {
    try {
      const rows = await this.db.select().from(licenses)
        .where(and(eq(licenses.boundType, boundType), eq(licenses.boundId, boundId), eq(licenses.status, "active")))
        .orderBy(desc(licenses.activatedAt));
      return Ok(rows.map((r) => rowToLicense(r)));
    } catch (err) {
      this.logger.error("Greška pri učitavanju aktivnih licenci", err);
      return Err("Greška pri učitavanju aktivnih licenci", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: CreateLicenseData): Promise<Result<License>> {
    try {
      const [row] = await this.db.insert(licenses).values({
        key: data.key,
        plan: data.plan,
        status: data.status,
        maxSubjects: data.maxSubjects ?? null,
        maxStorageBytes: data.maxStorageBytes ?? null,
        issuedToEmail: data.issuedToEmail ?? null,
        notes: data.notes ?? null,
        discountNote: data.discountNote ?? null,
        isTrial: data.isTrial,
        trialDays: data.trialDays ?? null,
        issuedBy: data.issuedBy ?? null,
        expiresAt: data.expiresAt ?? null,
        supersedesLicenseId: data.supersedesLicenseId ?? null,
      }).returning();
      return Ok(rowToLicense(row));
    } catch (err) {
      this.logger.error("Greška pri kreiranju licence", err);
      return Err("Greška pri kreiranju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<License>): Promise<Result<License>> {
    try {
      const values: Record<string, unknown> = { updatedAt: new Date() };
      for (const [k, v] of Object.entries(data)) {
        if (k === "id" || k === "key" || k === "createdAt") continue;
        values[k] = v;
      }
      const [row] = await this.db.update(licenses).set(values).where(eq(licenses.id, id)).returning();
      if (!row) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
      return Ok(rowToLicense(row));
    } catch (err) {
      this.logger.error("Greška pri ažuriranju licence", err);
      return Err("Greška pri ažuriranju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateIfStatus(id: number, expectedStatus: LicenseStatus, data: Partial<License>): Promise<Result<License | null>> {
    try {
      const values: Record<string, unknown> = { updatedAt: new Date() };
      for (const [k, v] of Object.entries(data)) {
        if (k === "id" || k === "key" || k === "createdAt") continue;
        values[k] = v;
      }
      const [row] = await this.db.update(licenses).set(values)
        .where(and(eq(licenses.id, id), eq(licenses.status, expectedStatus)))
        .returning();
      return Ok(row ? rowToLicense(row) : null);
    } catch (err) {
      this.logger.error("Greška pri ažuriranju licence", err);
      return Err("Greška pri ažuriranju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markExpired(cutoff: Date): Promise<Result<License[]>> {
    try {
      const rows = await this.db.update(licenses)
        .set({ status: "expired", updatedAt: new Date() })
        .where(and(eq(licenses.status, "active"), lte(licenses.expiresAt, cutoff)))
        .returning();
      return Ok(rows.map((r) => rowToLicense(r)));
    } catch (err) {
      this.logger.error("Greška pri isteku licenci", err);
      return Err("Greška pri isteku licenci", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findExpiringForReminder(from: Date, to: Date): Promise<Result<License[]>> {
    try {
      const rows = await this.db.select().from(licenses)
        .where(and(
          eq(licenses.status, "active"),
          gte(licenses.expiresAt, from),
          lte(licenses.expiresAt, to),
          isNull(licenses.lastReminderSentAt),
        ));
      return Ok(rows.map((r) => rowToLicense(r)));
    } catch (err) {
      this.logger.error("Greška pri učitavanju licenci za podsetnik", err);
      return Err("Greška pri učitavanju licenci za podsetnik", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      const rows = await this.db.delete(licenses).where(eq(licenses.id, id)).returning({ id: licenses.id });
      if (!rows[0]) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("Greška pri brisanju licence", err);
      return Err("Greška pri brisanju licence", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
