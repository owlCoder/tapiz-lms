import { eq, and, desc, gte, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activityLogs, assistants } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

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

  async getByAssistant(assistantId: number, days = 7): Promise<Result<ActivityLogDto[]>> {
    try {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const rows = await this.db
        .select()
        .from(activityLogs)
        .where(and(eq(activityLogs.assistantId, assistantId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt))
        .limit(100);
      return Ok(rows.map(rowToDto));
    } catch {
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getByFaculty(facultyId: number, days = 7): Promise<Result<ActivityLogDto[]>> {
    try {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      // Resolve all assistant IDs belonging to this faculty, then filter logs by assistantId.
      // activity_logs.faculty_id is intentionally not populated at write time (no extra DB
      // lookup in hot path), so we join through assistants instead.
      const facultyAssistants = await this.db
        .select({ id: assistants.id })
        .from(assistants)
        .where(eq(assistants.facultyId, facultyId));
      if (facultyAssistants.length === 0) return Ok([]);
      const ids = facultyAssistants.map((a) => a.id);
      const rows = await this.db
        .select()
        .from(activityLogs)
        .where(and(inArray(activityLogs.assistantId, ids), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt))
        .limit(200);
      return Ok(rows.map(rowToDto));
    } catch {
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getBySubject(subjectId: number, days = 7): Promise<Result<ActivityLogDto[]>> {
    try {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const rows = await this.db
        .select()
        .from(activityLogs)
        .where(and(eq(activityLogs.subjectId, subjectId), gte(activityLogs.createdAt, since)))
        .orderBy(desc(activityLogs.createdAt))
        .limit(100);
      return Ok(rows.map(rowToDto));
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
