import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  roomAvailability, studentGroups, teacherAvailability, timetableChangeRequests, timetableEntries, timetableEntryInstructors, timetableVersionHistory, timetableVersions
} from "../../db/schema";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import type {
  RoomAvailabilityDto,
  StudentGroupDto,
  TeacherAvailabilityDto,
  TimetableChangeRequestDto,
  TimetableChangeStatus,
  TimetableEntryDto,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
} from "../../../Domain/dto/timetable/TimetableDto";
import type {
  ITimetableRepository,
  RoomAvailabilityInput,
  StudentGroupInput,
  StudentGroupUpdate,
  TeacherAvailabilityInput,
  TimetableChangeRequestInput,
  TimetableCollisionQuery,
  TimetableEntryInput,
  TimetableEntryUpdate,
  TimetableVersionInput,
  TimetableVersionBatchInput,
} from "../../../Domain/repositories/timetable/ITimetableRepository";
import {
  loadCollidingEntries, loadEntriesByVersion, loadInstructorsForEntries, loadInstructorsForEntry, replaceEntryInstructors, toChangeRequestDto, toEntryDto, toHistoryDto, toRoomAvailabilityDto, toStudentGroupDto, toTeacherAvailabilityDto, toVersionDto
} from "./timetableRepositoryHelpers";
import { repoTry } from "../repoTry";

export class TimetableRepository implements ITimetableRepository {
  constructor(private readonly db: Db) {}

  // ── Versions ─────────────────────────────────────────────────────────────

  createVersion(data: TimetableVersionInput): Promise<Result<TimetableVersionDto>> {
    return repoTry("TimetableRepository.createVersion", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(timetableVersions)
        .values({
          facultyId: data.facultyId,
          studyProgramId: data.studyProgramId,
          semester: data.semester,
          academicYear: data.academicYear,
          label: data.label ?? "",
          status: data.status ?? "draft",
          createdByUserId: data.createdByUserId ?? null,
          generatedAt: data.generatedAt ?? null,
        })
        .returning();
      return toVersionDto(row);
    });
  }

  findVersionById(id: number): Promise<Result<TimetableVersionDto>> {
    return repoTry("TimetableRepository.findVersionById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(timetableVersions).where(eq(timetableVersions.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
      return toVersionDto(row);
    });
  }

  findVersionsByFaculty(facultyId: number): Promise<Result<TimetableVersionDto[]>> {
    return repoTry("TimetableRepository.findVersionsByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(timetableVersions)
        .where(eq(timetableVersions.facultyId, facultyId))
        .orderBy(desc(timetableVersions.createdAt));
      return rows.map(toVersionDto);
    });
  }

  findPublishedVersion(facultyId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableVersionDto | null>> {
    return repoTry("TimetableRepository.findPublishedVersion", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select()
        .from(timetableVersions)
        .where(and(
          eq(timetableVersions.facultyId, facultyId),
          eq(timetableVersions.studyProgramId, studyProgramId),
          eq(timetableVersions.semester, semester),
          eq(timetableVersions.academicYear, academicYear),
          eq(timetableVersions.status, "published"),
        ))
        .limit(1);
      return row ? toVersionDto(row) : null;
    });
  }

  publishVersion(id: number): Promise<Result<TimetableVersionDto>> {
    return repoTry("TimetableRepository.publishVersion", MessageCode.INTERNAL_ERROR, async () => {
      return await this.db.transaction(async (tx): Promise<Result<TimetableVersionDto>> => {
        const [draft] = await tx.select().from(timetableVersions).where(eq(timetableVersions.id, id)).for("update");
        if (!draft) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
        if (draft.status !== "draft") return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_DRAFT);

        // Atomically archive any currently-published version for the same tuple before
        // publishing this one — only one `published` version per tuple at a time.
        await tx
          .update(timetableVersions)
          .set({ status: "archived" })
          .where(and(
            eq(timetableVersions.facultyId, draft.facultyId),
            eq(timetableVersions.studyProgramId, draft.studyProgramId),
            eq(timetableVersions.semester, draft.semester),
            eq(timetableVersions.academicYear, draft.academicYear),
            eq(timetableVersions.status, "published"),
          ));

        const [row] = await tx
          .update(timetableVersions)
          .set({ status: "published", publishedAt: new Date() })
          .where(eq(timetableVersions.id, id))
          .returning();
        return Ok(toVersionDto(row));
      });
    });
  }

  archiveVersion(id: number): Promise<Result<TimetableVersionDto>> {
    return repoTry("TimetableRepository.archiveVersion", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .update(timetableVersions)
        .set({ status: "archived" })
        .where(eq(timetableVersions.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
      return toVersionDto(row);
    });
  }

  deleteVersion(id: number, facultyId: number): Promise<Result<boolean>> {
    return repoTry("TimetableRepository.deleteVersion", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(timetableVersions)
        .where(and(eq(timetableVersions.id, id), eq(timetableVersions.facultyId, facultyId)));
      return (result.rowCount ?? 0) > 0;
    });
  }

  // ── Entries ──────────────────────────────────────────────────────────────

  createEntry(data: TimetableEntryInput): Promise<Result<TimetableEntryDto>> {
    return repoTry("TimetableRepository.createEntry", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(timetableEntries)
        .values({
          versionId: data.versionId,
          subjectId: data.subjectId,
          roomId: data.roomId ?? null,
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime,
          sessionType: data.sessionType,
          groupLabel: data.groupLabel ?? "",
          parityWeek: data.parityWeek ?? "all",
          note: data.note ?? "",
          studentGroupId: data.studentGroupId ?? null,
        })
        .returning();
      await replaceEntryInstructors(this.db, row.id, data.instructorIds);
      return toEntryDto(row, data.instructorIds);
    });
  }

  /**
   * Bulk-inserts a whole generated timetable in 2 round trips instead of 3 per entry.
   *
   * Generation is the one path that writes hundreds of entries at once, and `createEntry` costs
   * three sequential round trips each (insert + delete instructors + insert instructors). At the
   * 300-group request ceiling that is ~900 round trips — at ~113ms each to Aiven that alone blows
   * past `vercel.json`'s 60s `maxDuration` while holding the single pooled connection open (see
   * apps/api/CLAUDE.md's Vercel Serverless Constraints).
   *
   * Runs in one transaction: a generated version is all-or-nothing, so a failure part-way can never
   * leave a half-written draft that the UI would present as a complete schedule.
   */
  async createEntriesBulk(entries: TimetableEntryInput[]): Promise<Result<number>> {
    if (entries.length === 0) return Ok(0);
    try {
      return await this.db.transaction(async (tx): Promise<Result<number>> => {
        const rows = await tx
          .insert(timetableEntries)
          .values(entries.map((data) => ({
            versionId: data.versionId,
            subjectId: data.subjectId,
            roomId: data.roomId ?? null,
            dayOfWeek: data.dayOfWeek,
            startTime: data.startTime,
            endTime: data.endTime,
            sessionType: data.sessionType,
            groupLabel: data.groupLabel ?? "",
            parityWeek: data.parityWeek ?? "all",
            note: data.note ?? "",
            studentGroupId: data.studentGroupId ?? null,
            isLocked: data.isLocked ?? false,
            lockedByUserId: data.lockedByUserId ?? null,
            lockedAt: data.lockedAt ?? null,
            occurrenceKey: data.occurrenceKey ?? "",
          })))
          .returning({ id: timetableEntries.id });

        // `.returning()` preserves the order of the supplied VALUES rows, so index i of `rows`
        // is the entry built from `entries[i]` — that pairing is what maps instructors correctly.
        const instructorRows = entries.flatMap((data, i) =>
          data.instructorIds.map((assistantId) => ({ entryId: rows[i].id, assistantId })));
        if (instructorRows.length > 0) {
          await tx.insert(timetableEntryInstructors).values(instructorRows);
        }
        return Ok(rows.length);
      });
    } catch (e) {
      getAppLogger().error("[TimetableRepository.createEntriesBulk]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async createVersionBatch(items: TimetableVersionBatchInput[]): Promise<Result<TimetableVersionDto[]>> {
    if (items.length === 0) return Ok([]);
    try {
      return await this.db.transaction(async (tx): Promise<Result<TimetableVersionDto[]>> => {
        const versionRows = await tx.insert(timetableVersions).values(items.map(({ version }) => ({
          facultyId: version.facultyId,
          studyProgramId: version.studyProgramId,
          semester: version.semester,
          academicYear: version.academicYear,
          label: version.label ?? "",
          status: version.status ?? "draft",
          createdByUserId: version.createdByUserId ?? null,
          generatedAt: version.generatedAt ?? null,
        }))).returning();

        const entries = items.flatMap((item, itemIndex) => item.entries.map((entry) => ({
          ...entry,
          versionId: versionRows[itemIndex].id,
        })));
        if (entries.length > 0) {
          const entryRows = await tx.insert(timetableEntries).values(entries.map((entry) => ({
            versionId: entry.versionId,
            subjectId: entry.subjectId,
            roomId: entry.roomId ?? null,
            dayOfWeek: entry.dayOfWeek,
            startTime: entry.startTime,
            endTime: entry.endTime,
            sessionType: entry.sessionType,
            groupLabel: entry.groupLabel ?? "",
            parityWeek: entry.parityWeek ?? "all",
            note: entry.note ?? "",
            studentGroupId: entry.studentGroupId ?? null,
            isLocked: entry.isLocked ?? false,
            lockedByUserId: entry.lockedByUserId ?? null,
            lockedAt: entry.lockedAt ?? null,
            occurrenceKey: entry.occurrenceKey ?? "",
          }))).returning({ id: timetableEntries.id });
          const instructorRows = entries.flatMap((entry, index) =>
            entry.instructorIds.map((assistantId) => ({ entryId: entryRows[index].id, assistantId })));
          if (instructorRows.length > 0) await tx.insert(timetableEntryInstructors).values(instructorRows);
        }
        return Ok(versionRows.map(toVersionDto));
      });
    } catch (error) {
      getAppLogger().error("[TimetableRepository.createVersionBatch]", error);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  findEntryById(id: number): Promise<Result<TimetableEntryDto>> {
    return repoTry("TimetableRepository.findEntryById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(timetableEntries).where(eq(timetableEntries.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_ENTRY_NOT_FOUND);
      const instructorIds = await loadInstructorsForEntry(this.db, id);
      return toEntryDto(row, instructorIds);
    });
  }

  findEntriesByVersion(versionId: number): Promise<Result<TimetableEntryDto[]>> {
    return repoTry("TimetableRepository.findEntriesByVersion", MessageCode.INTERNAL_ERROR, async () => {
      return await loadEntriesByVersion(this.db, versionId);
    });
  }

  findEntriesForInstructor(assistantId: number, versionId: number): Promise<Result<TimetableEntryDto[]>> {
    return repoTry("TimetableRepository.findEntriesForInstructor", MessageCode.INTERNAL_ERROR, async () => {
      // Join on the instructor link table rather than loading the whole version and filtering in
      // JS; `idx_timetable_entry_instructors_assistant_entry` serves this directly. Mirrors
      // `findEntriesForInstructorInFacultyYear` below.
      const rows = await this.db
        .select({ entry: timetableEntries })
        .from(timetableEntries)
        .innerJoin(timetableEntryInstructors, eq(timetableEntryInstructors.entryId, timetableEntries.id))
        .where(and(
          eq(timetableEntryInstructors.assistantId, assistantId),
          eq(timetableEntries.versionId, versionId),
        ))
        .orderBy(asc(timetableEntries.dayOfWeek), asc(timetableEntries.startTime));
      const entryIds = rows.map((r) => r.entry.id);
      const instructorsByEntry = await loadInstructorsForEntries(this.db, entryIds);
      return rows.map((r) => toEntryDto(r.entry, instructorsByEntry.get(r.entry.id) ?? []));
    });
  }

  /**
   * All of an instructor's entries across every *published* version in this faculty for one
   * academic year — regardless of study program/semester. Powers "My Timetable"'s zero-click
   * default (an assistant may teach across several programs/semesters at once; this finds all of
   * them in one pass instead of requiring the FM's exact (program, semester, year) tuple upfront).
   * One join query, not a per-version loop, to avoid N+1 round trips (apps/api/CLAUDE.md).
   */
  findEntriesForInstructorInFacultyYear(assistantId: number, facultyId: number, academicYear: string): Promise<Result<TimetableEntryDto[]>> {
    return repoTry("TimetableRepository.findEntriesForInstructorInFacultyYear", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ entry: timetableEntries })
        .from(timetableEntries)
        .innerJoin(timetableEntryInstructors, eq(timetableEntryInstructors.entryId, timetableEntries.id))
        .innerJoin(timetableVersions, eq(timetableVersions.id, timetableEntries.versionId))
        .where(and(
          eq(timetableEntryInstructors.assistantId, assistantId),
          eq(timetableVersions.facultyId, facultyId),
          eq(timetableVersions.academicYear, academicYear),
          eq(timetableVersions.status, "published"),
        ))
        .orderBy(asc(timetableEntries.dayOfWeek), asc(timetableEntries.startTime));
      const entryIds = rows.map((r) => r.entry.id);
      const instructorsByEntry = await loadInstructorsForEntries(this.db, entryIds);
      return rows.map((r) => toEntryDto(r.entry, instructorsByEntry.get(r.entry.id) ?? []));
    });
  }

  updateEntry(id: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>> {
    return repoTry("TimetableRepository.updateEntry", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof timetableEntries.$inferInsert> = { updatedAt: new Date() };
      if (data.subjectId !== undefined) updates.subjectId = data.subjectId;
      if (data.roomId !== undefined) updates.roomId = data.roomId;
      if (data.dayOfWeek !== undefined) updates.dayOfWeek = data.dayOfWeek;
      if (data.startTime !== undefined) updates.startTime = data.startTime;
      if (data.endTime !== undefined) updates.endTime = data.endTime;
      if (data.sessionType !== undefined) updates.sessionType = data.sessionType;
      if (data.groupLabel !== undefined) updates.groupLabel = data.groupLabel;
      if (data.parityWeek !== undefined) updates.parityWeek = data.parityWeek;
      if (data.note !== undefined) updates.note = data.note;
      if (data.studentGroupId !== undefined) updates.studentGroupId = data.studentGroupId;

      const [row] = await this.db
        .update(timetableEntries)
        .set(updates)
        .where(eq(timetableEntries.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_ENTRY_NOT_FOUND);

      if (data.instructorIds !== undefined) {
        await replaceEntryInstructors(this.db, id, data.instructorIds);
      }
      const instructorIds = data.instructorIds ?? (await loadInstructorsForEntry(this.db, id));
      return toEntryDto(row, instructorIds);
    });
  }

  deleteEntry(id: number): Promise<Result<boolean>> {
    return repoTry("TimetableRepository.deleteEntry", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.delete(timetableEntries).where(eq(timetableEntries.id, id));
      return (result.rowCount ?? 0) > 0;
    });
  }

  findCollidingEntries(query: TimetableCollisionQuery): Promise<Result<TimetableEntryDto[]>> {
    return repoTry("TimetableRepository.findCollidingEntries", MessageCode.INTERNAL_ERROR, async () => {
      return await loadCollidingEntries(this.db, query);
    });
  }

  setEntryLock(id: number, locked: boolean, userId: number | null): Promise<Result<TimetableEntryDto>> {
    return repoTry("TimetableRepository.setEntryLock", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .update(timetableEntries)
        .set({
          isLocked: locked,
          lockedByUserId: locked ? userId : null,
          lockedAt: locked ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(timetableEntries.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_ENTRY_NOT_FOUND);
      const instructorIds = await loadInstructorsForEntry(this.db, id);
      return toEntryDto(row, instructorIds);
    });
  }

  // ── Student groups ────────────────────────────────────────────────────────

  createStudentGroup(data: StudentGroupInput): Promise<Result<StudentGroupDto>> {
    return repoTry("TimetableRepository.createStudentGroup", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(studentGroups)
        .values({
          facultyId: data.facultyId,
          studyProgramId: data.studyProgramId,
          name: data.name,
          parentGroupId: data.parentGroupId ?? null,
          studentCount: data.studentCount ?? null,
        })
        .returning();
      return toStudentGroupDto(row);
    });
  }

  findStudentGroupById(id: number): Promise<Result<StudentGroupDto>> {
    return repoTry("TimetableRepository.findStudentGroupById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(studentGroups).where(eq(studentGroups.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_GROUP_NOT_FOUND);
      return toStudentGroupDto(row);
    });
  }

  findStudentGroupsByFaculty(facultyId: number): Promise<Result<StudentGroupDto[]>> {
    return repoTry("TimetableRepository.findStudentGroupsByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(studentGroups)
        .where(eq(studentGroups.facultyId, facultyId))
        .orderBy(asc(studentGroups.name));
      return rows.map(toStudentGroupDto);
    });
  }

  updateStudentGroup(id: number, data: StudentGroupUpdate): Promise<Result<StudentGroupDto>> {
    return repoTry("TimetableRepository.updateStudentGroup", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof studentGroups.$inferInsert> = {};
      if (data.name !== undefined) updates.name = data.name;
      if (data.parentGroupId !== undefined) updates.parentGroupId = data.parentGroupId;
      if (data.studentCount !== undefined) updates.studentCount = data.studentCount;

      const [row] = await this.db.update(studentGroups).set(updates).where(eq(studentGroups.id, id)).returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_GROUP_NOT_FOUND);
      return toStudentGroupDto(row);
    });
  }

  deleteStudentGroup(id: number, facultyId: number): Promise<Result<boolean>> {
    return repoTry("TimetableRepository.deleteStudentGroup", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(studentGroups)
        .where(and(eq(studentGroups.id, id), eq(studentGroups.facultyId, facultyId)));
      return (result.rowCount ?? 0) > 0;
    });
  }

  async findGroupHierarchyIds(groupId: number, facultyId: number): Promise<Result<number[]>> {
    const result = await this.findGroupRelations(groupId, facultyId);
    if (!result.ok) return result;
    return Ok(result.value.hierarchyIds);
  }

  /**
   * Both group sets the solver needs, resolved in one query: the full hierarchy (ancestors +
   * descendants, for "do these two placements share students?") and the ancestors-only chain
   * (for slot exclusivity — see the group-constraint comment in `HighsTimetableOptimizer`).
   */
  /** Pure in-memory hierarchy walk over an already-loaded faculty roster. */
  private static resolveRelations(
    all: (typeof studentGroups.$inferSelect)[],
    groupId: number,
  ): { hierarchyIds: number[]; ancestorIds: number[] } | null {
    const byId = new Map(all.map((g) => [g.id, g]));
    const root = byId.get(groupId);
    if (!root) return null;

    const ancestorIds = new Set<number>([groupId]);
    // Ancestors: walk parentGroupId up.
    let current = root;
    while (current.parentGroupId != null) {
      const parent = byId.get(current.parentGroupId);
      if (!parent) break;
      ancestorIds.add(parent.id);
      current = parent;
    }

    const ids = new Set<number>(ancestorIds);
    // Descendants: BFS down via parentGroupId.
    const queue = [groupId];
    while (queue.length > 0) {
      const parentId = queue.shift()!;
      for (const g of all) {
        if (g.parentGroupId === parentId && !ids.has(g.id)) {
          ids.add(g.id);
          queue.push(g.id);
        }
      }
    }
    return { hierarchyIds: [...ids], ancestorIds: [...ancestorIds] };
  }

  async findGroupRelations(
    groupId: number,
    facultyId: number,
  ): Promise<Result<{ hierarchyIds: number[]; ancestorIds: number[] }>> {
    try {
      const all = await this.db.select().from(studentGroups).where(eq(studentGroups.facultyId, facultyId));
      const relations = TimetableRepository.resolveRelations(all, groupId);
      if (!relations) return ErrCode(MessageCode.TIMETABLE_GROUP_NOT_FOUND);
      return Ok(relations);
    } catch (e) {
      getAppLogger().error("[TimetableRepository.findGroupRelations]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  /**
   * Same result as calling `findGroupRelations` per id, but reads the faculty's groups once.
   * The per-id version loads the whole `student_groups` table for the faculty on every call, so a
   * generation referencing 40 groups issued 40 identical full reads before this existed.
   */
  async findGroupRelationsMany(
    groupIds: number[],
    facultyId: number,
  ): Promise<Result<Map<number, { hierarchyIds: number[]; ancestorIds: number[] }>>> {
    if (groupIds.length === 0) return Ok(new Map());
    try {
      const all = await this.db.select().from(studentGroups).where(eq(studentGroups.facultyId, facultyId));
      const out = new Map<number, { hierarchyIds: number[]; ancestorIds: number[] }>();
      for (const groupId of groupIds) {
        const relations = TimetableRepository.resolveRelations(all, groupId);
        // A group outside this faculty is simply absent, matching the caller's existing
        // "skip on error" behavior rather than failing the whole generation.
        if (relations) out.set(groupId, relations);
      }
      return Ok(out);
    } catch (e) {
      getAppLogger().error("[TimetableRepository.findGroupRelationsMany]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  // ── Teacher / room availability ──────────────────────────────────────────

  createTeacherAvailability(data: TeacherAvailabilityInput): Promise<Result<TeacherAvailabilityDto>> {
    return repoTry("TimetableRepository.createTeacherAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(teacherAvailability)
        .values({
          assistantId: data.assistantId,
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime,
          kind: data.kind ?? "unavailable",
        })
        .returning();
      return toTeacherAvailabilityDto(row);
    });
  }

  findTeacherAvailability(assistantId: number): Promise<Result<TeacherAvailabilityDto[]>> {
    return repoTry("TimetableRepository.findTeacherAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(teacherAvailability)
        .where(eq(teacherAvailability.assistantId, assistantId))
        .orderBy(asc(teacherAvailability.dayOfWeek), asc(teacherAvailability.startTime));
      return rows.map(toTeacherAvailabilityDto);
    });
  }

  findTeacherAvailabilityForAssistants(assistantIds: number[]): Promise<Result<TeacherAvailabilityDto[]>> {
    return repoTry("TimetableRepository.findTeacherAvailabilityForAssistants", MessageCode.INTERNAL_ERROR, async () => {
      if (assistantIds.length === 0) return [];
      const rows = await this.db
        .select()
        .from(teacherAvailability)
        .where(inArray(teacherAvailability.assistantId, assistantIds));
      return rows.map(toTeacherAvailabilityDto);
    });
  }

  deleteTeacherAvailability(id: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("TimetableRepository.deleteTeacherAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(teacherAvailability)
        .where(and(eq(teacherAvailability.id, id), eq(teacherAvailability.assistantId, assistantId)));
      return (result.rowCount ?? 0) > 0;
    });
  }

  createRoomAvailability(data: RoomAvailabilityInput): Promise<Result<RoomAvailabilityDto>> {
    return repoTry("TimetableRepository.createRoomAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(roomAvailability)
        .values({
          roomId: data.roomId,
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime,
        })
        .returning();
      return toRoomAvailabilityDto(row);
    });
  }

  findRoomAvailability(roomId: number): Promise<Result<RoomAvailabilityDto[]>> {
    return repoTry("TimetableRepository.findRoomAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(roomAvailability)
        .where(eq(roomAvailability.roomId, roomId))
        .orderBy(asc(roomAvailability.dayOfWeek), asc(roomAvailability.startTime));
      return rows.map(toRoomAvailabilityDto);
    });
  }

  findRoomAvailabilityForRooms(roomIds: number[]): Promise<Result<RoomAvailabilityDto[]>> {
    return repoTry("TimetableRepository.findRoomAvailabilityForRooms", MessageCode.INTERNAL_ERROR, async () => {
      if (roomIds.length === 0) return [];
      const rows = await this.db
        .select()
        .from(roomAvailability)
        .where(inArray(roomAvailability.roomId, roomIds));
      return rows.map(toRoomAvailabilityDto);
    });
  }

  deleteRoomAvailability(id: number, roomId: number): Promise<Result<boolean>> {
    return repoTry("TimetableRepository.deleteRoomAvailability", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(roomAvailability)
        .where(and(eq(roomAvailability.id, id), eq(roomAvailability.roomId, roomId)));
      return (result.rowCount ?? 0) > 0;
    });
  }

  // ── Change requests ──────────────────────────────────────────────────────

  createChangeRequest(data: TimetableChangeRequestInput): Promise<Result<TimetableChangeRequestDto>> {
    return repoTry("TimetableRepository.createChangeRequest", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(timetableChangeRequests)
        .values({
          entryId: data.entryId,
          requestedByUserId: data.requestedByUserId,
          requestedByRole: data.requestedByRole,
          changeType: data.changeType,
          proposedInstructorId: data.proposedInstructorId ?? null,
          proposedRoomId: data.proposedRoomId ?? null,
          proposedDayOfWeek: data.proposedDayOfWeek ?? null,
          proposedStartTime: data.proposedStartTime ?? null,
          proposedEndTime: data.proposedEndTime ?? null,
          reason: data.reason ?? "",
        })
        .returning();
      return toChangeRequestDto(row);
    });
  }

  findChangeRequestById(id: number): Promise<Result<TimetableChangeRequestDto>> {
    return repoTry("TimetableRepository.findChangeRequestById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(timetableChangeRequests).where(eq(timetableChangeRequests.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_FOUND);
      return toChangeRequestDto(row);
    });
  }

  findPendingChangeRequestsForFaculty(facultyId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    return repoTry("TimetableRepository.findPendingChangeRequestsForFaculty", MessageCode.INTERNAL_ERROR, async () => {
      // No facultyId column on timetable_change_requests — join through entries -> versions.
      const rows = await this.db
        .select({ request: timetableChangeRequests })
        .from(timetableChangeRequests)
        .innerJoin(timetableEntries, eq(timetableChangeRequests.entryId, timetableEntries.id))
        .innerJoin(timetableVersions, eq(timetableEntries.versionId, timetableVersions.id))
        .where(and(eq(timetableVersions.facultyId, facultyId), eq(timetableChangeRequests.status, "pending")))
        .orderBy(asc(timetableChangeRequests.createdAt));
      return rows.map((r) => toChangeRequestDto(r.request));
    });
  }

  findChangeRequestsForUser(userId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    return repoTry("TimetableRepository.findChangeRequestsForUser", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(timetableChangeRequests)
        .where(eq(timetableChangeRequests.requestedByUserId, userId))
        .orderBy(desc(timetableChangeRequests.createdAt));
      return rows.map(toChangeRequestDto);
    });
  }

  decideChangeRequest(id: number, status: TimetableChangeStatus, decidedByUserId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>> {
    return repoTry("TimetableRepository.decideChangeRequest", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .update(timetableChangeRequests)
        .set({ status, decidedByUserId, decidedAt: new Date(), decisionNote: decisionNote ?? "" })
        .where(and(eq(timetableChangeRequests.id, id), eq(timetableChangeRequests.status, "pending")))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_PENDING);
      return toChangeRequestDto(row);
    });
  }

  // ── History ──────────────────────────────────────────────────────────────

  appendHistory(versionId: number, changedByUserId: number | null, changeSummary: string, snapshot: TimetableEntryDto[]): Promise<Result<TimetableVersionHistoryDto>> {
    return repoTry("TimetableRepository.appendHistory", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(timetableVersionHistory)
        .values({ versionId, changedByUserId, changeSummary, snapshotJson: snapshot })
        .returning();
      return toHistoryDto(row);
    });
  }

  findHistoryForVersion(versionId: number): Promise<Result<TimetableVersionHistoryDto[]>> {
    return repoTry("TimetableRepository.findHistoryForVersion", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(timetableVersionHistory)
        .where(eq(timetableVersionHistory.versionId, versionId))
        .orderBy(desc(timetableVersionHistory.createdAt));
      return rows.map(toHistoryDto);
    });
  }
}

// Re-export for callers that only need the instructor-batch loader (service uses it for PDF assembly).
export { loadInstructorsForEntries };
