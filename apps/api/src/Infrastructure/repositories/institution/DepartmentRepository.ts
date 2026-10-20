import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { departments } from "../../db/schema";
import type { Department } from "../../../Domain/models/Department";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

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

  findByFaculty(facultyId: number): Promise<Result<Department[]>> {
    return repoTry("DepartmentRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(departments).where(eq(departments.facultyId, facultyId)).orderBy(departments.name);
      return rows.map(rowToDepartment);
    });
  }

  findById(id: number): Promise<Result<Department | null>> {
    return repoTry("DepartmentRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(departments).where(eq(departments.id, id)).limit(1);
      return rows[0] ? rowToDepartment(rows[0]) : null;
    });
  }

  create(data: Omit<Department, "id" | "createdAt">): Promise<Result<Department>> {
    return repoTry("DepartmentRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, departments, {
        facultyId: data.facultyId,
        name: data.name,
        shortName: data.shortName,
        isActive: data.isActive ?? true,
      });
      return rowToDepartment(row);
    });
  }

  update(id: number, data: Partial<Omit<Department, "id" | "createdAt">>): Promise<Result<Department>> {
    return repoTry("DepartmentRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, departments, data, eq(departments.id, id));
      if (!row) return ErrCode(MessageCode.DEPARTMENT_NOT_FOUND);
      return rowToDepartment(row);
    });
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("DepartmentRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(departments).where(eq(departments.id, id));
      return;
    });
  }
}
