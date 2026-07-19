import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { departmentQuotaAllocations, departments } from "../../db/schema";
import type { DepartmentQuotaAllocation } from "../../../Domain/models/DepartmentQuotaAllocation";
import type {
  IDepartmentQuotaRepository,
  UpsertDepartmentQuotaData,
} from "../../../Domain/repositories/institution/IDepartmentQuotaRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";

function rowToAllocation(row: typeof departmentQuotaAllocations.$inferSelect): DepartmentQuotaAllocation {
  return {
    id: row.id,
    departmentId: row.departmentId,
    maxStorageBytes: row.maxStorageBytes,
    maxLicenseSeats: row.maxLicenseSeats,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class DepartmentQuotaRepository implements IDepartmentQuotaRepository {
  constructor(private readonly db: Db) {}

  async findByDepartment(departmentId: number): Promise<Result<DepartmentQuotaAllocation | null>> {
    try {
      const rows = await this.db.select().from(departmentQuotaAllocations)
        .where(eq(departmentQuotaAllocations.departmentId, departmentId)).limit(1);
      return Ok(rows[0] ? rowToAllocation(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju kvote departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByFaculty(facultyId: number): Promise<Result<DepartmentQuotaAllocation[]>> {
    try {
      const rows = await this.db.select({ allocation: departmentQuotaAllocations })
        .from(departmentQuotaAllocations)
        .innerJoin(departments, eq(departmentQuotaAllocations.departmentId, departments.id))
        .where(eq(departments.facultyId, facultyId));
      return Ok(rows.map((r) => rowToAllocation(r.allocation)));
    } catch {
      return Err("Greška pri učitavanju kvota departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsert(departmentId: number, data: UpsertDepartmentQuotaData): Promise<Result<DepartmentQuotaAllocation>> {
    try {
      const [row] = await this.db.insert(departmentQuotaAllocations)
        .values({
          departmentId,
          maxStorageBytes: data.maxStorageBytes,
          maxLicenseSeats: data.maxLicenseSeats,
          createdBy: data.createdBy,
        })
        .onConflictDoUpdate({
          target: departmentQuotaAllocations.departmentId,
          set: { maxStorageBytes: data.maxStorageBytes, maxLicenseSeats: data.maxLicenseSeats, updatedAt: new Date() },
        })
        .returning();
      return Ok(rowToAllocation(row));
    } catch {
      return Err("Greška pri čuvanju kvote departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertWithValidation(
    departmentId: number,
    facultyId: number,
    data: UpsertDepartmentQuotaData,
    validate: (siblings: DepartmentQuotaAllocation[]) => Result<void>,
  ): Promise<Result<DepartmentQuotaAllocation>> {
    try {
      return await this.db.transaction(async (tx): Promise<Result<DepartmentQuotaAllocation>> => {
        // FOR UPDATE on every department row of this faculty serializes concurrent quota
        // upserts for the same faculty, so the sibling-sum read below can't go stale between
        // this lock and the write (same precedent as ExamRepository.register's seat-count race guard).
        await tx.select({ id: departments.id }).from(departments).where(eq(departments.facultyId, facultyId)).for("update");

        const siblingRows = await tx.select({ allocation: departmentQuotaAllocations })
          .from(departmentQuotaAllocations)
          .innerJoin(departments, eq(departmentQuotaAllocations.departmentId, departments.id))
          .where(eq(departments.facultyId, facultyId));
        const siblings = siblingRows.map((r) => rowToAllocation(r.allocation));

        const validated = validate(siblings);
        if (!validated.ok) return validated as Result<DepartmentQuotaAllocation>;

        const [row] = await tx.insert(departmentQuotaAllocations)
          .values({
            departmentId,
            maxStorageBytes: data.maxStorageBytes,
            maxLicenseSeats: data.maxLicenseSeats,
            createdBy: data.createdBy,
          })
          .onConflictDoUpdate({
            target: departmentQuotaAllocations.departmentId,
            set: { maxStorageBytes: data.maxStorageBytes, maxLicenseSeats: data.maxLicenseSeats, updatedAt: new Date() },
          })
          .returning();
        return Ok(rowToAllocation(row));
      });
    } catch {
      return Err("Greška pri čuvanju kvote departmana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
