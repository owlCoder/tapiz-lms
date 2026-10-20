import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { chairs } from "../../db/schema";
import type { Chair } from "../../../Domain/models/Chair";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function rowToChair(row: typeof chairs.$inferSelect): Chair {
  return {
    id: row.id,
    departmentId: row.departmentId,
    name: row.name,
    shortName: row.shortName,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export class ChairRepository implements IChairRepository {
  constructor(private readonly db: Db) {}

  findByDepartment(departmentId: number): Promise<Result<Chair[]>> {
    return repoTry("ChairRepository.findByDepartment", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(chairs).where(eq(chairs.departmentId, departmentId)).orderBy(chairs.name);
      return rows.map(rowToChair);
    });
  }

  findById(id: number): Promise<Result<Chair | null>> {
    return repoTry("ChairRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(chairs).where(eq(chairs.id, id)).limit(1);
      return rows[0] ? rowToChair(rows[0]) : null;
    });
  }

  create(data: Omit<Chair, "id" | "createdAt">): Promise<Result<Chair>> {
    return repoTry("ChairRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, chairs, {
        departmentId: data.departmentId,
        name: data.name,
        shortName: data.shortName,
        isActive: data.isActive ?? true,
      });
      return rowToChair(row);
    });
  }

  update(id: number, data: Partial<Omit<Chair, "id" | "createdAt">>): Promise<Result<Chair>> {
    return repoTry("ChairRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, chairs, data, eq(chairs.id, id));
      if (!row) return ErrCode(MessageCode.CHAIR_NOT_FOUND);
      return rowToChair(row);
    });
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("ChairRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(chairs).where(eq(chairs.id, id));
      return;
    });
  }
}
