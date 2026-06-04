import { eq, and, desc, gte } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activityLogs, assistants } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export type ActivityEntity = "post" | "material" | "quiz" | "form" | "session" | "scoresheet" | "practical";
export type ActivityAction  = "created" | "updated" | "deleted" | "published" | "unpublished" | "locked" | "graded" | "submitted";

export interface ActivityLogDto {
  id: number;
  assistantId: number | null;
  facultyId: number | null;
  subjectId: number | null;
  entity: ActivityEntity;
  action: ActivityAction;
  entityId: number | null;
  entityTitle: string;
  createdAt: Date;
}

export interface LogEntryInput {
  assistantId?: number | null;
  facultyId?: number | null;
  subjectId?: number | null;
  entity: ActivityEntity;
  action: ActivityAction;
  entityId?: number | null;
  entityTitle?: string;
}

export class ActivityLogRepository {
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

  async getByAssistant(assistantId: number, days = 7, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    try {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const offset = (query.page - 1) * query.limit;
      const totalRows = await this.db
        .select({ count: activityLogs.id })
        .from(activityLogs)
        .where(and(eq(activityLogs.assistantId, assistantId), gte(activityLogs.createdAt, since)));
      const total = totalRows.length;
      const rows = await this.db
        .select()
        .from(activityLogs)
        .where(and(eq(activityLogs.assistantId, assistantId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt))
        .limit(query.limit)
        .offset(offset);
      return Ok({
        data: rows.map(rowToDto),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      });
    } catch {
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getByFaculty(facultyId: number, days = 7, query: PageQuery): Promise<Result<PageResult<ActivityLogDto>>> {
    try {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const offset = (query.page - 1) * query.limit;
      // activity_logs.faculty_id is never populated at write time; join through assistants instead.
      // Inner join naturally excludes logs whose assistantId was set to null (deleted assistants).
      const totalRows = await this.db
        .select({ logId: activityLogs.id })
        .from(activityLogs)
        .innerJoin(assistants, eq(activityLogs.assistantId, assistants.id))
        .where(and(eq(assistants.facultyId, facultyId), gte(activityLogs.createdAt, since)));
      const total = totalRows.length;
      const rows = await this.db
        .select({ log: activityLogs })
        .from(activityLogs)
        .innerJoin(assistants, eq(activityLogs.assistantId, assistants.id))
        .where(and(eq(assistants.facultyId, facultyId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt))
        .limit(query.limit)
        .offset(offset);
      return Ok({
        data: rows.map((r) => rowToDto(r.log)),
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      });
    } catch {
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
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
