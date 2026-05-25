import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { departments } from "../../db/schema";
import type { Department } from "../../../Domain/models/Department";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function rowToDepartment(row: typeof departments.$inferSelect): Department {
  return {
    id: row.id,
    facultyId: row.facultyId,
    name: row.name,
    shortName: row.shortName,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export class DepartmentRepository implements IDepartmentRepository {
  constructor(private readonly db: Db) {}

  async findByFaculty(facultyId: number): Promise<Result<Department[]>> {
    try {
      const rows = await this.db.select().from(departments).where(eq(departments.facultyId, facultyId)).orderBy(departments.name);
      return Ok(rows.map(rowToDepartment));
    } catch {
      return Err("Greška pri učitavanju departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Department | null>> {
    try {
      const rows = await this.db.select().from(departments).where(eq(departments.id, id)).limit(1);
      return Ok(rows[0] ? rowToDepartment(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<Department, "id" | "createdAt">): Promise<Result<Department>> {
    try {
      const [row] = await this.db.insert(departments).values({
        facultyId: data.facultyId,
        name: data.name,
        shortName: data.shortName,
        isActive: data.isActive ?? true,
      }).returning();
      return Ok(rowToDepartment(row));
    } catch {
      return Err("Greška pri kreiranju departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Omit<Department, "id" | "createdAt">>): Promise<Result<Department>> {
    try {
      const [row] = await this.db.update(departments).set(data).where(eq(departments.id, id)).returning();
      if (!row) return Err("Departman nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(rowToDepartment(row));
    } catch {
      return Err("Greška pri ažuriranju departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(departments).where(eq(departments.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
