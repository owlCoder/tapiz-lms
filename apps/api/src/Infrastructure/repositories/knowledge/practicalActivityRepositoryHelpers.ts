import { asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  activityAttachments,
  activitySubmissions,
  practicalActivities,
} from "../../db/schema";
import type {
  CreatePracticalActivityDto,
  PracticalActivityDetailDto,
  PracticalActivitySummaryDto,
  UpdatePracticalActivityDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { hasVisibilityStarted } from "../../../shared/visibility";

export async function loadPracticalActivitySummaries(
  db: Db,
  subjectId: number,
  visibleOnly: boolean,
): Promise<PracticalActivitySummaryDto[]> {
  const rows = await db
    .select({
      id: practicalActivities.id,
      title: practicalActivities.title,
      activityType: practicalActivities.activityType,
      visibleFrom: practicalActivities.visibleFrom,
      uploadsOpenAt: practicalActivities.uploadsOpenAt,
      uploadsCloseAt: practicalActivities.uploadsCloseAt,
      maxFileSizeMb: practicalActivities.maxFileSizeMb,
      createdAt: practicalActivities.createdAt,
      attachmentCount: count(activityAttachments.id),
    })
    .from(practicalActivities)
    .leftJoin(activityAttachments, eq(activityAttachments.activity_id, practicalActivities.id))
    .where(eq(practicalActivities.subject_id, subjectId))
    .groupBy(practicalActivities.id)
    .orderBy(desc(practicalActivities.createdAt));

  const activityIds = rows.map((row) => row.id);
  const submissionCounts = activityIds.length > 0
    ? await db
      .select({ activity_id: activitySubmissions.activity_id, cnt: count() })
      .from(activitySubmissions)
      .where(inArray(activitySubmissions.activity_id, activityIds))
      .groupBy(activitySubmissions.activity_id)
    : [];

  const submissionsByActivity = new Map(submissionCounts.map((row) => [row.activity_id, row.cnt]));
  const now = new Date();

  return rows
    .filter((row) => !visibleOnly || hasVisibilityStarted(row.visibleFrom, now))
    .map((row) => ({ ...row, submissionCount: submissionsByActivity.get(row.id) ?? 0 }));
}

export async function loadPracticalActivityDetail(
  db: Db,
  id: number,
): Promise<PracticalActivityDetailDto | null> {
  const rows = await db.select().from(practicalActivities).where(eq(practicalActivities.id, id)).limit(1);
  if (!rows[0]) return null;

  const activity = rows[0];
  const attachmentRows = await db
    .select()
    .from(activityAttachments)
    .where(eq(activityAttachments.activity_id, id))
    .orderBy(asc(activityAttachments.uploadedAt));
  const [{ submissionCount }] = await db
    .select({ submissionCount: count() })
    .from(activitySubmissions)
    .where(eq(activitySubmissions.activity_id, id));

  return {
    id: activity.id,
    subject_id: activity.subject_id,
    title: activity.title,
    activityType: activity.activityType,
    description: activity.description,
    visibleFrom: activity.visibleFrom,
    uploadsOpenAt: activity.uploadsOpenAt,
    uploadsCloseAt: activity.uploadsCloseAt,
    allowedMimeTypes: (activity.allowedMimeTypes as string[]) ?? [],
    maxFileSizeMb: activity.maxFileSizeMb,
    scoreColumnId: activity.scoreColumnId,
    attachmentCount: attachmentRows.length,
    submissionCount,
    createdAt: activity.createdAt,
    attachments: attachmentRows.map((attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      uploadedAt: attachment.uploadedAt,
    })),
  };
}

export function buildCreatePracticalActivityInsert(
  assistantId: number,
  subjectId: number,
  dto: CreatePracticalActivityDto,
): typeof practicalActivities.$inferInsert {
  return {
    subject_id: subjectId,
    assistant_id: assistantId,
    title: dto.title,
    activityType: dto.activityType ?? "kolokvijum",
    description: dto.description ?? "",
    visibleFrom: dto.visibleFrom ? new Date(dto.visibleFrom) : null,
    uploadsOpenAt: dto.uploadsOpenAt ? new Date(dto.uploadsOpenAt) : null,
    uploadsCloseAt: dto.uploadsCloseAt ? new Date(dto.uploadsCloseAt) : null,
    allowedMimeTypes: (dto.allowedMimeTypes ?? []) as unknown as typeof practicalActivities.$inferInsert["allowedMimeTypes"],
    maxFileSizeMb: dto.maxFileSizeMb ?? 10,
    scoreColumnId: dto.scoreColumnId ?? null,
  };
}

export function buildPracticalActivityUpdateValues(
  dto: UpdatePracticalActivityDto,
): Partial<typeof practicalActivities.$inferInsert> {
  const values: Partial<typeof practicalActivities.$inferInsert> = { updatedAt: new Date() };
  if (dto.title !== undefined) values.title = dto.title;
  if (dto.activityType !== undefined) values.activityType = dto.activityType;
  if (dto.description !== undefined) values.description = dto.description;
  if (dto.visibleFrom !== undefined) values.visibleFrom = dto.visibleFrom ? new Date(dto.visibleFrom) : null;
  if (dto.uploadsOpenAt !== undefined) values.uploadsOpenAt = dto.uploadsOpenAt ? new Date(dto.uploadsOpenAt) : null;
  if (dto.uploadsCloseAt !== undefined) values.uploadsCloseAt = dto.uploadsCloseAt ? new Date(dto.uploadsCloseAt) : null;
  if (dto.allowedMimeTypes !== undefined) {
    values.allowedMimeTypes = dto.allowedMimeTypes as unknown as typeof practicalActivities.$inferInsert["allowedMimeTypes"];
  }
  if (dto.maxFileSizeMb !== undefined) values.maxFileSizeMb = dto.maxFileSizeMb;
  if (dto.scoreColumnId !== undefined) values.scoreColumnId = dto.scoreColumnId;
  return values;
}

export async function hasPracticalActivityAccess(
  db: Db,
  id: number,
  assistantId: number,
): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT 1 FROM practical_activities pa
    WHERE pa.id = ${id}
      AND (
        EXISTS (SELECT 1 FROM subjects s WHERE s.id = pa.subject_id AND s.assistant_id = ${assistantId})
        OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = pa.subject_id AND sa.assistant_id = ${assistantId})
      )
    LIMIT 1
  `);
  const [rows] = result as unknown as [unknown[], unknown];
  return rows.length > 0;
}
