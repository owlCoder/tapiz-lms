import { eq, and, desc, gte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activityLogs, assistants } from "../../db/schema";
import { type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { ActivityAction, ActivityEntity, ActivityLogDto, LogEntryInput } from "../../../Domain/dto/activityLog/ActivityLogDto";
import type { IActivityLogRepository } from "../../../Domain/repositories/activityLog/IActivityLogRepository";
import { repoTry } from "../repoTry";

export class ActivityLogRepository implements IActivityLogRepository {
  constructor(private readonly db: Db) {}

  async log(entry: LogEntryInput): Promise<void> {
    try {
      await this.db.insert(activityLogs).values({
        assistantId: entry.assistantId ?? null,
        facultyId:   entry.facultyId  ?? null,
        subjectId:   entry.subjectId  ?? null,
        entity:      entry.entity,
        action:      entry.action,
        entityId:    entry.entityId   ?? null,
        entityTitle: entry.entityTitle ?? "",
      });
    } catch {
      // fire-and-forget: never throw
    }
  }

  getByAssistant(assistantId: number, days = 7, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    return repoTry("ActivityLogRepository.getByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const offset = (query.page - 1) * query.limit;
      const totalRows = await this.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(activityLogs)
        .where(and(eq(activityLogs.assistantId, assistantId), gte(activityLogs.createdAt, since)));
      const total = totalRows[0]?.count ?? 0;
      const rows = await this.db
        .select()
        .from(activityLogs)
        .where(and(eq(activityLogs.assistantId, assistantId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
        .limit(query.limit)
        .offset(offset);
      return {
        data: rows.map(rowToDto),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    });
  }

  getByFaculty(facultyId: number, days = 7, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    return repoTry("ActivityLogRepository.getByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const offset = (query.page - 1) * query.limit;
      // activity_logs.faculty_id is never populated at write time; join through assistants instead.
      // Inner join naturally excludes logs whose assistantId was set to null (deleted assistants).
      const totalRows = await this.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(activityLogs)
        .innerJoin(assistants, eq(activityLogs.assistantId, assistants.id))
        .where(and(eq(assistants.facultyId, facultyId), gte(activityLogs.createdAt, since)));
      const total = totalRows[0]?.count ?? 0;
      const rows = await this.db
        .select({ log: activityLogs })
        .from(activityLogs)
        .innerJoin(assistants, eq(activityLogs.assistantId, assistants.id))
        .where(and(eq(assistants.facultyId, facultyId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
        .limit(query.limit)
        .offset(offset);
      return {
        data: rows.map((r) => rowToDto(r.log)),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      };
    });
  }
}

function rowToDto(row: typeof activityLogs.$inferSelect): ActivityLogDto {
  return {
    id:          row.id,
    assistantId: row.assistantId,
    facultyId:   row.facultyId,
    subjectId:   row.subjectId,
    entity:      row.entity      as ActivityEntity,
    action:      row.action      as ActivityAction,
    entityId:    row.entityId,
    entityTitle: row.entityTitle,
    createdAt:   row.createdAt,
  };
}
