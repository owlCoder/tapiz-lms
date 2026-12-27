import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { assistants, departments, faculties, facultyManagers, students, studyPrograms } from "../../db/schema";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { repoTry } from "../repoTry";
import { invalidateFacultyRow } from "../../cache/institutionRowCache";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function rowToFaculty(row: typeof faculties.$inferSelect): Faculty {
  return {
    id: row.id,
    universityId: row.universityId,
    name: row.name,
    shortName: row.shortName,
    city: row.city,
    contactEmail: row.contactEmail,
    website: row.website,
    plan: row.plan as Faculty["plan"],
    licenseActive: row.licenseActive,
    licenseExpiresAt: row.licenseExpiresAt,
    licenseUpdatedAt: row.licenseUpdatedAt,
    isActive: row.isActive,
    logoUrl: row.logoUrl ?? null,
    createdAt: row.createdAt,
    byosStorageEnabled: row.byosStorageEnabled ?? false,
    byosStorageProviderId: row.byosStorageProviderId ?? null,
  };
}

export class FacultyRepository implements IFacultyRepository {
  constructor(
    private readonly db: Db,
    private readonly logger: ILogger,
  ) {}

  findAll(): Promise<Result<Faculty[]>> {
    return repoTry("FacultyRepository.findAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(faculties).orderBy(faculties.name);
      return rows.map(rowToFaculty);
    });
  }

  findById(id: number): Promise<Result<Faculty | null>> {
    return repoTry("FacultyRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(faculties).where(eq(faculties.id, id)).limit(1);
      return rows[0] ? rowToFaculty(rows[0]) : null;
    });
  }

  findByUniversity(universityId: number): Promise<Result<Faculty[]>> {
    return repoTry("FacultyRepository.findByUniversity", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(faculties).where(eq(faculties.universityId, universityId)).orderBy(faculties.name);
      return rows.map(rowToFaculty);
    });
  }

  create(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>> {
    return repoTry("FacultyRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, faculties, {
        universityId: data.universityId,
        name: data.name,
        shortName: data.shortName,
        city: data.city,
        contactEmail: data.contactEmail,
        website: data.website,
        plan: data.plan,
        licenseActive: data.licenseActive ?? false,
        licenseExpiresAt: data.licenseExpiresAt,
        isActive: data.isActive ?? true,
        byosStorageEnabled: data.byosStorageEnabled ?? false,
        byosStorageProviderId: data.byosStorageProviderId ?? null,
      });
      return rowToFaculty(row);
    });
  }

  async update(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>> {
    try {
      const [row] = await updateAndReturn(this.db, faculties, data, eq(faculties.id, id));
      await invalidateFacultyRow(id);
      if (!row) return ErrCode(MessageCode.FACULTY_NOT_FOUND);
      return Ok(rowToFaculty(row));
    } catch (err) {
      this.logger.error("[FacultyRepository.update]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  /** Whether people or academic structure still belong to the faculty. */
  hasDependents(id: number): Promise<Result<boolean>> {
    return repoTry("FacultyRepository.hasDependents", MessageCode.INTERNAL_ERROR, async () => {
      const found = await Promise.all([students, assistants, facultyManagers, departments, studyPrograms].map((table) =>
        this.db.select({ id: table.id }).from(table).where(eq(table.facultyId, id)).limit(1)));
      return found.some((rows) => rows.length > 0);
    });
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("FacultyRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(faculties).where(eq(faculties.id, id));
      await invalidateFacultyRow(id);
      return;
    });
  }
}

