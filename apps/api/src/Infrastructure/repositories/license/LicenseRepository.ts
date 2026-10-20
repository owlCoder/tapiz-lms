import { and, desc, eq, gte, isNull, lte, or, sql, like } from "drizzle-orm";
import type { Db } from "../../db/index";
import { licenses, faculties, universities } from "../../db/schema";
import type { License, LicenseBoundType, LicenseStatus } from "../../../Domain/models/License";
import type { ILicenseRepository, CreateLicenseData } from "../../../Domain/repositories/license/ILicenseRepository";
import type { LicenseListQueryDto } from "../../../Domain/dto/license/licenseDtos";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { isPlanType } from "../../../Domain/types";
import { deleteAndReturn, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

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
        const lowered = pattern.toLowerCase();
        filters.push(or(like(sql`lower(${licenses.key})`, lowered), like(sql`lower(${licenses.issuedToEmail})`, lowered), like(sql`lower(${licenses.discountNote})`, lowered))!);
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
      this.logger.error("[LicenseRepository.list]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findById(id: number): Promise<Result<License | null>> {
    try {
      const rows = await this.db.select().from(licenses).where(eq(licenses.id, id)).limit(1);
      return Ok(rows[0] ? rowToLicense(rows[0]) : null);
    } catch (err) {
      this.logger.error("[LicenseRepository.findById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findByKey(key: string): Promise<Result<License | null>> {
    try {
      const rows = await this.db.select().from(licenses).where(eq(licenses.key, key)).limit(1);
      return Ok(rows[0] ? rowToLicense(rows[0]) : null);
    } catch (err) {
      this.logger.error("[LicenseRepository.findByKey]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findActiveForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<License[]>> {
    try {
      const rows = await this.db.select().from(licenses)
        .where(and(eq(licenses.boundType, boundType), eq(licenses.boundId, boundId), eq(licenses.status, "active")))
        .orderBy(desc(licenses.activatedAt));
      return Ok(rows.map((r) => rowToLicense(r)));
    } catch (err) {
      this.logger.error("[LicenseRepository.findActiveForBinding]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async create(data: CreateLicenseData): Promise<Result<License>> {
    try {
      const row = await insertAndReturn(this.db, licenses, {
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
      });
      return Ok(rowToLicense(row));
    } catch (err) {
      this.logger.error("[LicenseRepository.create]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async update(id: number, data: Partial<License>): Promise<Result<License>> {
    try {
      const values: Partial<typeof licenses.$inferInsert> = { updatedAt: new Date() };
      for (const [k, v] of Object.entries(data)) {
        if (k === "id" || k === "key" || k === "createdAt") continue;
        Object.assign(values, { [k]: v });
      }
      const [row] = await updateAndReturn(this.db, licenses, values, eq(licenses.id, id));
      if (!row) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
      return Ok(rowToLicense(row));
    } catch (err) {
      this.logger.error("[LicenseRepository.update]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async updateIfStatus(id: number, expectedStatus: LicenseStatus, data: Partial<License>): Promise<Result<License | null>> {
    try {
      const values: Partial<typeof licenses.$inferInsert> = { updatedAt: new Date() };
      for (const [k, v] of Object.entries(data)) {
        if (k === "id" || k === "key" || k === "createdAt") continue;
        Object.assign(values, { [k]: v });
      }
      const [row] = await updateAndReturn(this.db, licenses, values,
        and(eq(licenses.id, id), eq(licenses.status, expectedStatus))!);
      return Ok(row ? rowToLicense(row) : null);
    } catch (err) {
      this.logger.error("[LicenseRepository.updateIfStatus]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async markExpired(cutoff: Date): Promise<Result<License[]>> {
    try {
      const rows = await updateAndReturn(this.db, licenses,
        { status: "expired", updatedAt: new Date() },
        and(eq(licenses.status, "active"), lte(licenses.expiresAt, cutoff))!);
      return Ok(rows.map((r) => rowToLicense(r)));
    } catch (err) {
      this.logger.error("[LicenseRepository.markExpired]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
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
      this.logger.error("[LicenseRepository.findExpiringForReminder]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      const rows = await deleteAndReturn(this.db, licenses, eq(licenses.id, id));
      if (!rows[0]) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[LicenseRepository.delete]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
