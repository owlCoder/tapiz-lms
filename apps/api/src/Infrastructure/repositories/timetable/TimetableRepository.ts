import { and, asc, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { timetableChangeRequests, timetableEntries, timetableVersionHistory, timetableVersions } from "../../db/schema";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type {
  TimetableChangeRequestDto,
  TimetableChangeStatus,
  TimetableEntryDto,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
} from "../../../Domain/dto/timetable/TimetableDto";
import type {
  ITimetableRepository,
  TimetableChangeRequestInput,
  TimetableCollisionQuery,
  TimetableEntryInput,
  TimetableEntryUpdate,
  TimetableVersionInput,
} from "../../../Domain/repositories/timetable/ITimetableRepository";
import {
  loadCollidingEntries,
  loadEntriesByVersion,
  loadInstructorsForEntries,
  loadInstructorsForEntry,
  replaceEntryInstructors,
  toChangeRequestDto,
  toEntryDto,
  toHistoryDto,
  toVersionDto,
} from "./timetableRepositoryHelpers";

export class TimetableRepository implements ITimetableRepository {
  constructor(private readonly db: Db) {}

  // ── Versions ─────────────────────────────────────────────────────────────

  async createVersion(data: TimetableVersionInput): Promise<Result<TimetableVersionDto>> {
    try {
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
      return Ok(toVersionDto(row));
    } catch {
      return Err("Greška pri kreiranju verzije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findVersionById(id: number): Promise<Result<TimetableVersionDto>> {
    try {
      const [row] = await this.db.select().from(timetableVersions).where(eq(timetableVersions.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
      return Ok(toVersionDto(row));
    } catch {
      return Err("Greška pri učitavanju verzije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findVersionsByFaculty(facultyId: number): Promise<Result<TimetableVersionDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(timetableVersions)
        .where(eq(timetableVersions.facultyId, facultyId))
        .orderBy(desc(timetableVersions.createdAt));
      return Ok(rows.map(toVersionDto));
    } catch {
      return Err("Greška pri učitavanju verzija rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPublishedVersion(facultyId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableVersionDto | null>> {
    try {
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
      return Ok(row ? toVersionDto(row) : null);
    } catch {
      return Err("Greška pri učitavanju objavljene verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async publishVersion(id: number): Promise<Result<TimetableVersionDto>> {
    try {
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
    } catch {
      return Err("Greška pri objavljivanju verzije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async archiveVersion(id: number): Promise<Result<TimetableVersionDto>> {
    try {
      const [row] = await this.db
        .update(timetableVersions)
        .set({ status: "archived" })
        .where(eq(timetableVersions.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
      return Ok(toVersionDto(row));
    } catch {
      return Err("Greška pri arhiviranju verzije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteVersion(id: number, facultyId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(timetableVersions)
        .where(and(eq(timetableVersions.id, id), eq(timetableVersions.facultyId, facultyId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju verzije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ── Entries ──────────────────────────────────────────────────────────────

  async createEntry(data: TimetableEntryInput): Promise<Result<TimetableEntryDto>> {
    try {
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
        })
        .returning();
      await replaceEntryInstructors(this.db, row.id, data.instructorIds);
      return Ok(toEntryDto(row, data.instructorIds));
    } catch {
      return Err("Greška pri kreiranju termina rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEntryById(id: number): Promise<Result<TimetableEntryDto>> {
    try {
      const [row] = await this.db.select().from(timetableEntries).where(eq(timetableEntries.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_ENTRY_NOT_FOUND);
      const instructorIds = await loadInstructorsForEntry(this.db, id);
      return Ok(toEntryDto(row, instructorIds));
    } catch {
      return Err("Greška pri učitavanju termina rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEntriesByVersion(versionId: number): Promise<Result<TimetableEntryDto[]>> {
    try {
      return Ok(await loadEntriesByVersion(this.db, versionId));
    } catch {
      return Err("Greška pri učitavanju termina rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEntriesForInstructor(assistantId: number, versionId: number): Promise<Result<TimetableEntryDto[]>> {
    try {
      const all = await loadEntriesByVersion(this.db, versionId);
      return Ok(all.filter((e) => e.instructorIds.includes(assistantId)));
    } catch {
      return Err("Greška pri učitavanju ličnog rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateEntry(id: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>> {
    try {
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
      return Ok(toEntryDto(row, instructorIds));
    } catch {
      return Err("Greška pri izmeni termina rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteEntry(id: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.delete(timetableEntries).where(eq(timetableEntries.id, id));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju termina rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findCollidingEntries(query: TimetableCollisionQuery): Promise<Result<TimetableEntryDto[]>> {
    try {
      return Ok(await loadCollidingEntries(this.db, query));
    } catch {
      return Err("Greška pri proveri kolizije termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ── Change requests ──────────────────────────────────────────────────────

  async createChangeRequest(data: TimetableChangeRequestInput): Promise<Result<TimetableChangeRequestDto>> {
    try {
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
      return Ok(toChangeRequestDto(row));
    } catch {
      return Err("Greška pri kreiranju zahteva za izmenu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findChangeRequestById(id: number): Promise<Result<TimetableChangeRequestDto>> {
    try {
      const [row] = await this.db.select().from(timetableChangeRequests).where(eq(timetableChangeRequests.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_FOUND);
      return Ok(toChangeRequestDto(row));
    } catch {
      return Err("Greška pri učitavanju zahteva za izmenu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPendingChangeRequestsForFaculty(facultyId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    try {
      // No facultyId column on timetable_change_requests — join through entries -> versions.
      const rows = await this.db
        .select({ request: timetableChangeRequests })
        .from(timetableChangeRequests)
        .innerJoin(timetableEntries, eq(timetableChangeRequests.entryId, timetableEntries.id))
        .innerJoin(timetableVersions, eq(timetableEntries.versionId, timetableVersions.id))
        .where(and(eq(timetableVersions.facultyId, facultyId), eq(timetableChangeRequests.status, "pending")))
        .orderBy(asc(timetableChangeRequests.createdAt));
      return Ok(rows.map((r) => toChangeRequestDto(r.request)));
    } catch {
      return Err("Greška pri učitavanju zahteva na čekanju", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findChangeRequestsForUser(userId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(timetableChangeRequests)
        .where(eq(timetableChangeRequests.requestedByUserId, userId))
        .orderBy(desc(timetableChangeRequests.createdAt));
      return Ok(rows.map(toChangeRequestDto));
    } catch {
      return Err("Greška pri učitavanju mojih zahteva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async decideChangeRequest(id: number, status: TimetableChangeStatus, decidedByUserId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>> {
    try {
      const [row] = await this.db
        .update(timetableChangeRequests)
        .set({ status, decidedByUserId, decidedAt: new Date(), decisionNote: decisionNote ?? "" })
        .where(and(eq(timetableChangeRequests.id, id), eq(timetableChangeRequests.status, "pending")))
        .returning();
      if (!row) return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_PENDING);
      return Ok(toChangeRequestDto(row));
    } catch {
      return Err("Greška pri obradi zahteva za izmenu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ── History ──────────────────────────────────────────────────────────────

  async appendHistory(versionId: number, changedByUserId: number | null, changeSummary: string, snapshot: TimetableEntryDto[]): Promise<Result<TimetableVersionHistoryDto>> {
    try {
      const [row] = await this.db
        .insert(timetableVersionHistory)
        .values({ versionId, changedByUserId, changeSummary, snapshotJson: snapshot })
        .returning();
      return Ok(toHistoryDto(row));
    } catch {
      return Err("Greška pri upisu istorije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findHistoryForVersion(versionId: number): Promise<Result<TimetableVersionHistoryDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(timetableVersionHistory)
        .where(eq(timetableVersionHistory.versionId, versionId))
        .orderBy(desc(timetableVersionHistory.createdAt));
      return Ok(rows.map(toHistoryDto));
    } catch {
      return Err("Greška pri učitavanju istorije rasporeda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

// Re-export for callers that only need the instructor-batch loader (service uses it for PDF assembly).
export { loadInstructorsForEntries };
