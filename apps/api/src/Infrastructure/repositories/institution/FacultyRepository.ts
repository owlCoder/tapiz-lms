import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { faculties } from "../../db/schema";
import type { Faculty } from "../../../Domain/models/Faculty";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import { ErrorCode, MessageCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";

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
    licenseId: row.licenseId ?? null,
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

  async findAll(): Promise<Result<Faculty[]>> {
    try {
      const rows = await this.db.select().from(faculties).orderBy(faculties.name);
      return Ok(rows.map(rowToFaculty));
    } catch {
      return Err("Greška pri učitavanju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Faculty | null>> {
    try {
      const rows = await this.db.select().from(faculties).where(eq(faculties.id, id)).limit(1);
      return Ok(rows[0] ? rowToFaculty(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByUniversity(universityId: number): Promise<Result<Faculty[]>> {
    try {
      const rows = await this.db.select().from(faculties).where(eq(faculties.universityId, universityId)).orderBy(faculties.name);
      return Ok(rows.map(rowToFaculty));
    } catch {
      return Err("Greška pri učitavanju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>> {
    try {
      const [row] = await this.db.insert(faculties).values({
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
      }).returning();
      return Ok(rowToFaculty(row));
    } catch {
      return Err("Greška pri kreiranju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>> {
    try {
      const [row] = await this.db.update(faculties).set(data).where(eq(faculties.id, id)).returning();
      if (!row) return ErrCode(MessageCode.FACULTY_NOT_FOUND);
      return Ok(rowToFaculty(row));
    } catch (err) {
      this.logger.error("Greška pri ažuriranju fakulteta", err);
      return Err("Greška pri ažuriranju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(faculties).where(eq(faculties.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

