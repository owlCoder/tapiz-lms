import { desc, lt, eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { auditLogs } from "../../db/schema";
import type { IAuditRepository } from "../../../Domain/repositories/audit/IAuditRepository";
import type { CreateAuditDto, AuditQueryDto, AuditLogDto } from "../../../Domain/dto/audit/AuditDto";
import type { PageResult } from "../../../shared/pagination";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export class AuditRepository implements IAuditRepository {
  constructor(private readonly db: Db) {}

  private map(row: typeof auditLogs.$inferSelect): AuditLogDto {
    return {
      id:         row.id,
      actorId:    row.actorId,
      actorRole:  row.actorRole,
      facultyId:  row.facultyId,
      action:     row.action,
      entityType: row.entityType,
      entityId:   row.entityId,
      meta:       row.meta,
      createdAt:  row.createdAt.toISOString(),
    };
  }

  async create(dto: CreateAuditDto): Promise<void> {
    try {
      await this.db.insert(auditLogs).values({
        actorId:    dto.actorId,
        actorRole:  dto.actorRole,
        facultyId:  dto.facultyId ?? null,
        action:     dto.action,
        entityType: dto.entityType ?? null,
        entityId:   dto.entityId ?? null,
        meta:       dto.meta ?? null,
      });
    } catch {
      // audit failures must not break the main flow
    }
  }

  async findAll(query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>> {
    try {
      const { page, limit, facultyId, action } = query;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (facultyId !== undefined) conditions.push(eq(auditLogs.facultyId, facultyId));
      if (action !== undefined)    conditions.push(eq(auditLogs.action, action));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [{ count }] = await this.db
        .select({ count: sql<number>`COUNT(*)::int` })
        .from(auditLogs)
        .where(where);

      const rows = await this.db
        .select()
        .from(auditLogs)
        .where(where)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset(offset);

      return Ok({
        data:       rows.map(r => this.map(r)),
        total:      count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      });
    } catch {
      return Err("Greška pri učitavanju audit logova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteOlderThan(cutoff: Date): Promise<Result<number>> {
    try {
      const result = await this.db
        .delete(auditLogs)
        .where(lt(auditLogs.createdAt, cutoff))
        .returning({ id: auditLogs.id });
      return Ok(result.length);
    } catch {
      return Err("Greška pri brisanju audit logova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
