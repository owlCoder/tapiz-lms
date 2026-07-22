import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { universities } from "../../db/schema";
import type { University } from "../../../Domain/models/University";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import { ErrorCode, MessageCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";

function rowToUniversity(row: typeof universities.$inferSelect): University {
  return {
    id: row.id,
    name: row.name,
    shortName: row.shortName,
    city: row.city,
    country: row.country,
    contactEmail: row.contactEmail,
    website: row.website,
    plan: row.plan as University["plan"],
    licenseActive: row.licenseActive,
    licenseId: row.licenseId ?? null,
    licenseExpiresAt: row.licenseExpiresAt,
    licenseUpdatedAt: row.licenseUpdatedAt,
    isActive: row.isActive,
    createdAt: row.createdAt,
    byosStorageEnabled: row.byosStorageEnabled ?? false,
    byosStorageProviderId: row.byosStorageProviderId ?? null,
    notificationRetentionMonths: row.notificationRetentionMonths ?? null,
    activityLogRetentionMonths: row.activityLogRetentionMonths ?? null,
    auditLogRetentionMonths: row.auditLogRetentionMonths ?? null,
    officeHoursRetentionMonths: row.officeHoursRetentionMonths ?? null,
    quizAttemptPayloadRetentionMonths: row.quizAttemptPayloadRetentionMonths ?? null,
  };
}

export class UniversityRepository implements IUniversityRepository {
  constructor(private readonly db: Db) {}

  async findAll(): Promise<Result<University[]>> {
    try {
      const rows = await this.db.select().from(universities).orderBy(universities.name);
      return Ok(rows.map(rowToUniversity));
    } catch {
      return Err("Greška pri učitavanju univerziteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<University | null>> {
    try {
      const rows = await this.db.select().from(universities).where(eq(universities.id, id)).limit(1);
      return Ok(rows[0] ? rowToUniversity(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju univerziteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<University, "id" | "createdAt">): Promise<Result<University>> {
    try {
      const [row] = await this.db.insert(universities).values({
        name: data.name,
        shortName: data.shortName,
        city: data.city,
        country: data.country ?? "Serbia",
        contactEmail: data.contactEmail,
        website: data.website,
        plan: data.plan,
        licenseActive: data.licenseActive ?? false,
        licenseExpiresAt: data.licenseExpiresAt,
        isActive: data.isActive ?? true,
      }).returning();
      return Ok(rowToUniversity(row));
    } catch {
      return Err("Greška pri kreiranju univerziteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>> {
    try {
      const [row] = await this.db.update(universities).set(data).where(eq(universities.id, id)).returning();
      if (!row) return ErrCode(MessageCode.UNIVERSITY_NOT_FOUND);
      return Ok(rowToUniversity(row));
    } catch {
      return Err("Greška pri ažuriranju univerziteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(universities).where(eq(universities.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju univerziteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
