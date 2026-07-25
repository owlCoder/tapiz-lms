import { and, eq, inArray, lt, gt, ne, or, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  roomAvailability,
  studentGroups,
  teacherAvailability,
  timetableChangeRequests,
  timetableEntries,
  timetableEntryInstructors,
  timetableVersionHistory,
  timetableVersions,
} from "../../db/schema";
import type {
  RoomAvailabilityDto,
  StudentGroupDto,
  TeacherAvailabilityDto,
  TeacherAvailabilityKind,
  TimetableChangeRequestDto,
  TimetableChangeStatus,
  TimetableChangeType,
  TimetableEntryDto,
  TimetableParityWeek,
  TimetableSessionType,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
  TimetableVersionStatus,
} from "../../../Domain/dto/timetable/TimetableDto";
import type { TimetableCollisionQuery } from "../../../Domain/repositories/timetable/ITimetableRepository";

export function toVersionDto(row: typeof timetableVersions.$inferSelect): TimetableVersionDto {
  return {
    id: row.id,
    facultyId: row.facultyId,
    studyProgramId: row.studyProgramId,
    semester: row.semester,
    academicYear: row.academicYear,
    status: row.status as TimetableVersionStatus,
    label: row.label,
    generatedAt: row.generatedAt,
    publishedAt: row.publishedAt,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt,
  };
}

export function toEntryDto(row: typeof timetableEntries.$inferSelect, instructorIds: number[]): TimetableEntryDto {
  return {
    id: row.id,
    versionId: row.versionId,
    subjectId: row.subjectId,
    roomId: row.roomId,
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    sessionType: row.sessionType as TimetableSessionType,
    groupLabel: row.groupLabel,
    parityWeek: row.parityWeek as TimetableParityWeek,
    note: row.note,
    instructorIds,
    isLocked: row.isLocked,
    lockedByUserId: row.lockedByUserId,
    lockedAt: row.lockedAt,
    occurrenceKey: row.occurrenceKey,
    studentGroupId: row.studentGroupId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toStudentGroupDto(row: typeof studentGroups.$inferSelect): StudentGroupDto {
  return {
    id: row.id,
    facultyId: row.facultyId,
    studyProgramId: row.studyProgramId,
    name: row.name,
    parentGroupId: row.parentGroupId,
    studentCount: row.studentCount,
    createdAt: row.createdAt,
  };
}

export function toTeacherAvailabilityDto(row: typeof teacherAvailability.$inferSelect): TeacherAvailabilityDto {
  return {
    id: row.id,
    assistantId: row.assistantId,
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    kind: row.kind as TeacherAvailabilityKind,
    createdAt: row.createdAt,
  };
}

export function toRoomAvailabilityDto(row: typeof roomAvailability.$inferSelect): RoomAvailabilityDto {
  return {
    id: row.id,
    roomId: row.roomId,
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    createdAt: row.createdAt,
  };
}

export function toChangeRequestDto(row: typeof timetableChangeRequests.$inferSelect): TimetableChangeRequestDto {
  return {
    id: row.id,
    entryId: row.entryId,
    requestedByUserId: row.requestedByUserId,
    requestedByRole: row.requestedByRole,
    changeType: row.changeType as TimetableChangeType,
    proposedInstructorId: row.proposedInstructorId,
    proposedRoomId: row.proposedRoomId,
    proposedDayOfWeek: row.proposedDayOfWeek,
    proposedStartTime: row.proposedStartTime,
    proposedEndTime: row.proposedEndTime,
    reason: row.reason,
    status: row.status as TimetableChangeStatus,
    decidedByUserId: row.decidedByUserId,
    decidedAt: row.decidedAt,
    decisionNote: row.decisionNote,
    createdAt: row.createdAt,
  };
}

export function toHistoryDto(row: typeof timetableVersionHistory.$inferSelect): TimetableVersionHistoryDto {
  return {
    id: row.id,
    versionId: row.versionId,
    changedByUserId: row.changedByUserId,
    changeSummary: row.changeSummary,
    snapshotJson: row.snapshotJson as TimetableEntryDto[],
    createdAt: row.createdAt,
  };
}

/** Batch-loads instructor assistantIds for a list of entries, keyed by entryId (avoids N+1). */
export async function loadInstructorsForEntries(db: Db, entryIds: number[]): Promise<Map<number, number[]>> {
  const map = new Map<number, number[]>();
  if (entryIds.length === 0) return map;
  const rows = await db
    .select()
    .from(timetableEntryInstructors)
    .where(inArray(timetableEntryInstructors.entryId, entryIds));
  for (const r of rows) {
    const list = map.get(r.entryId) ?? [];
    list.push(r.assistantId);
    map.set(r.entryId, list);
  }
  return map;
}

export async function loadInstructorsForEntry(db: Db, entryId: number): Promise<number[]> {
  const rows = await db
    .select()
    .from(timetableEntryInstructors)
    .where(eq(timetableEntryInstructors.entryId, entryId));
  return rows.map((r) => r.assistantId);
}

/** Replaces an entry's instructor set (delete-then-insert; small N, no need for a diff). */
export async function replaceEntryInstructors(db: Db, entryId: number, instructorIds: number[]): Promise<void> {
  await db.delete(timetableEntryInstructors).where(eq(timetableEntryInstructors.entryId, entryId));
  if (instructorIds.length > 0) {
    await db.insert(timetableEntryInstructors).values(instructorIds.map((assistantId) => ({ entryId, assistantId })));
  }
}

/** Two parity values collide unless they're opposite (`odd` vs `even`) — `all` collides with everything. */
function parityCompatible(a: TimetableParityWeek, b: TimetableParityWeek): boolean {
  if (a === "all" || b === "all") return true;
  return a === b;
}

/**
 * Real collision check: same dayOfWeek + (same roomId OR shared instructor) + overlapping
 * [startTime,endTime) within the same version, filtered post-query for parity compatibility
 * (parity is cheap to check in JS and keeps the SQL simple — entry counts per version are small).
 */
export async function loadCollidingEntries(db: Db, query: TimetableCollisionQuery): Promise<TimetableEntryDto[]> {
  const targetConditions = [];
  if (query.roomId != null) targetConditions.push(eq(timetableEntries.roomId, query.roomId));

  let instructorEntryIds: number[] = [];
  if (query.instructorIds && query.instructorIds.length > 0) {
    const rows = await db
      .select({ entryId: timetableEntryInstructors.entryId })
      .from(timetableEntryInstructors)
      .where(inArray(timetableEntryInstructors.assistantId, query.instructorIds));
    instructorEntryIds = [...new Set(rows.map((r) => r.entryId))];
  }
  if (instructorEntryIds.length > 0) targetConditions.push(inArray(timetableEntries.id, instructorEntryIds));

  if (targetConditions.length === 0) return [];

  const conditions = [
    eq(timetableEntries.versionId, query.versionId),
    eq(timetableEntries.dayOfWeek, query.dayOfWeek),
    lt(timetableEntries.startTime, query.endTime),
    gt(timetableEntries.endTime, query.startTime),
    or(...targetConditions)!,
  ];
  if (query.excludeEntryId != null) conditions.push(ne(timetableEntries.id, query.excludeEntryId));

  const rows = await db.select().from(timetableEntries).where(and(...conditions));
  const filtered = rows.filter((r) => parityCompatible(r.parityWeek as TimetableParityWeek, query.parityWeek));
  if (filtered.length === 0) return [];

  const instructorsByEntry = await loadInstructorsForEntries(db, filtered.map((r) => r.id));
  return filtered.map((r) => toEntryDto(r, instructorsByEntry.get(r.id) ?? []));
}

export async function loadEntriesByVersion(db: Db, versionId: number): Promise<TimetableEntryDto[]> {
  const rows = await db
    .select()
    .from(timetableEntries)
    .where(eq(timetableEntries.versionId, versionId))
    .orderBy(asc(timetableEntries.dayOfWeek), asc(timetableEntries.startTime));
  const instructorsByEntry = await loadInstructorsForEntries(db, rows.map((r) => r.id));
  return rows.map((r) => toEntryDto(r, instructorsByEntry.get(r.id) ?? []));
}
