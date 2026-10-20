import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { departmentQuotaAllocations, departments } from "../../db/schema";
import type { DepartmentQuotaAllocation } from "../../../Domain/models/DepartmentQuotaAllocation";
import type {
  IDepartmentQuotaRepository,
  UpsertDepartmentQuotaData,
} from "../../../Domain/repositories/institution/IDepartmentQuotaRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { repoTry } from "../repoTry";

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

  findByDepartment(departmentId: number): Promise<Result<DepartmentQuotaAllocation | null>> {
    return repoTry("DepartmentQuotaRepository.findByDepartment", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(departmentQuotaAllocations)
        .where(eq(departmentQuotaAllocations.departmentId, departmentId)).limit(1);
      return rows[0] ? rowToAllocation(rows[0]) : null;
    });
  }

  findByFaculty(facultyId: number): Promise<Result<DepartmentQuotaAllocation[]>> {
    return repoTry("DepartmentQuotaRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ allocation: departmentQuotaAllocations })
        .from(departmentQuotaAllocations)
        .innerJoin(departments, eq(departmentQuotaAllocations.departmentId, departments.id))
        .where(eq(departments.facultyId, facultyId));
      return rows.map((r) => rowToAllocation(r.allocation));
    });
  }

  upsert(departmentId: number, data: UpsertDepartmentQuotaData): Promise<Result<DepartmentQuotaAllocation>> {
    return repoTry("DepartmentQuotaRepository.upsert", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        await tx.insert(departmentQuotaAllocations)
        .values({
          departmentId,
          maxStorageBytes: data.maxStorageBytes,
          maxLicenseSeats: data.maxLicenseSeats,
          createdBy: data.createdBy,
        })
        .onDuplicateKeyUpdate({ set: { maxStorageBytes: data.maxStorageBytes, maxLicenseSeats: data.maxLicenseSeats, updatedAt: new Date() } });
        const [row] = await tx.select().from(departmentQuotaAllocations)
          .where(eq(departmentQuotaAllocations.departmentId, departmentId)).for("update");
        if (!row) throw new Error(`Could not read quota for department ${departmentId}`);
        return rowToAllocation(row);
      });
    });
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

        await tx.insert(departmentQuotaAllocations)
          .values({
            departmentId,
            maxStorageBytes: data.maxStorageBytes,
            maxLicenseSeats: data.maxLicenseSeats,
            createdBy: data.createdBy,
          })
          .onDuplicateKeyUpdate({ set: { maxStorageBytes: data.maxStorageBytes, maxLicenseSeats: data.maxLicenseSeats, updatedAt: new Date() } });
        const [row] = await tx.select().from(departmentQuotaAllocations)
          .where(eq(departmentQuotaAllocations.departmentId, departmentId)).for("update");
        if (!row) throw new Error(`Could not read quota for department ${departmentId}`);
        return Ok(rowToAllocation(row));
      });
    } catch (e) {
      getAppLogger().error("[DepartmentQuotaRepository.upsertWithValidation]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }
}
