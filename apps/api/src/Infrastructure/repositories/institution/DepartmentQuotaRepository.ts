import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { departmentQuotaAllocations, departments } from "../../db/schema";
import type { DepartmentQuotaAllocation } from "../../../Domain/models/DepartmentQuotaAllocation";
import type {
  IDepartmentQuotaRepository,
  UpsertDepartmentQuotaData,
} from "../../../Domain/repositories/institution/IDepartmentQuotaRepository";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";

function rowToAllocation(row: typeof departmentQuotaAllocations.$inferSelect): DepartmentQuotaAllocation {
  return {
    id: row.id,
    departmentId: row.departmentId,
    maxStorageBytes: row.maxStorageBytes,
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
          createdBy: data.createdBy,
        })
        .onDuplicateKeyUpdate({ set: { maxStorageBytes: data.maxStorageBytes, updatedAt: new Date() } });
        const [row] = await tx.select().from(departmentQuotaAllocations)
          .where(eq(departmentQuotaAllocations.departmentId, departmentId)).for("update");
        if (!row) throw new Error(`Could not read quota for department ${departmentId}`);
        return rowToAllocation(row);
      });
    });
  }
}
