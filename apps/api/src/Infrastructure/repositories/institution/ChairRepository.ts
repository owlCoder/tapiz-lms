import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { chairs } from "../../db/schema";
import type { Chair } from "../../../Domain/models/Chair";
import type { IChairRepository } from "../../../Domain/repositories/institution/IChairRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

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

  async findByDepartment(departmentId: number): Promise<Result<Chair[]>> {
    try {
      const rows = await this.db.select().from(chairs).where(eq(chairs.departmentId, departmentId)).orderBy(chairs.name);
      return Ok(rows.map(rowToChair));
    } catch {
      return Err("Greška pri učitavanju katedri", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Chair | null>> {
    try {
      const rows = await this.db.select().from(chairs).where(eq(chairs.id, id)).limit(1);
      return Ok(rows[0] ? rowToChair(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju katedre", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<Chair, "id" | "createdAt">): Promise<Result<Chair>> {
    try {
      const [row] = await this.db.insert(chairs).values({
        departmentId: data.departmentId,
        name: data.name,
        shortName: data.shortName,
        isActive: data.isActive ?? true,
      }).returning();
      return Ok(rowToChair(row));
    } catch {
      return Err("Greška pri kreiranju katedre", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, data: Partial<Omit<Chair, "id" | "createdAt">>): Promise<Result<Chair>> {
    try {
      const [row] = await this.db.update(chairs).set(data).where(eq(chairs.id, id)).returning();
      if (!row) return Err("Katedra nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(rowToChair(row));
    } catch {
      return Err("Greška pri ažuriranju katedre", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(chairs).where(eq(chairs.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju katedre", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
