import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistants, faculties, students, universities } from "../../db/schema";
import type { University } from "../../../Domain/models/University";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { invalidateUniversityRow } from "../../cache/institutionRowCache";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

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

  findAll(): Promise<Result<University[]>> {
    return repoTry("UniversityRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(universities).orderBy(universities.name);
      return rows.map(rowToUniversity);
    });
  }

  findById(id: number): Promise<Result<University | null>> {
    return repoTry("UniversityRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(universities).where(eq(universities.id, id)).limit(1);
      return rows[0] ? rowToUniversity(rows[0]) : null;
    });
  }

  create(data: Omit<University, "id" | "createdAt">): Promise<Result<University>> {
    return repoTry("UniversityRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, universities, {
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
      });
      return rowToUniversity(row);
    });
  }

  update(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>> {
    return repoTry("UniversityRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, universities, data, eq(universities.id, id));
      await invalidateUniversityRow(id);
      if (!row) return ErrCode(MessageCode.UNIVERSITY_NOT_FOUND);
      return rowToUniversity(row);
    });
  }

  /** Whether faculties or people still belong to the university. */
  hasDependents(id: number): Promise<Result<boolean>> {
    return repoTry("UniversityRepository.hasDependents", MessageCode.INTERNAL_ERROR, async () => {
      const found = await Promise.all([faculties, students, assistants].map((table) =>
        this.db.select({ id: table.id }).from(table).where(eq(table.universityId, id)).limit(1)));
      return found.some((rows) => rows.length > 0);
    });
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("UniversityRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(universities).where(eq(universities.id, id));
      await invalidateUniversityRow(id);
      return;
    });
  }
}
