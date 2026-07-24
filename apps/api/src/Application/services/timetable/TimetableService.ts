import type {
  TimetableChangeRequestDto,
  TimetableEntryDto,
  TimetableEntryWithNamesDto,
  TimetableParityWeek,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
} from "../../../Domain/dto/timetable/TimetableDto";
import type {
  ITimetableRepository,
  TimetableEntryUpdate,
} from "../../../Domain/repositories/timetable/ITimetableRepository";
import type { IResourceBookingRepository } from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type {
  CreateEntryInput,
  GenerateVersionInput,
  ITimetableService,
  SubmitChangeRequestInput,
  TimetablePdfRow,
} from "../../../Domain/services/timetable/ITimetableService";
import { Err, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { TimetableMailClient } from "./TimetableMailClient";

/** Room types considered compatible with each `sessionType` for the generation algorithm. */
const COMPATIBLE_ROOM_TYPES: Record<string, string[]> = {
  lecture: ["lecture_hall", "classroom"],
  exercise_computer: ["lab"],
  exercise_auditory: ["classroom", "lecture_hall"],
  other: ["classroom", "lecture_hall", "lab", "office", "defense_hall"],
};

/** Candidate weekly slots the greedy generator walks through in order (Mon-Fri, 08:00-20:00, 90-minute blocks). */
const CANDIDATE_SLOTS: { dayOfWeek: number; startTime: string; endTime: string }[] = (() => {
  const slots: { dayOfWeek: number; startTime: string; endTime: string }[] = [];
  for (let day = 1; day <= 5; day++) {
    for (let hour = 8; hour < 20; hour += 2) {
      const start = `${String(hour).padStart(2, "0")}:00`;
      const end = `${String(hour + 1).padStart(2, "0")}:30`;
      slots.push({ dayOfWeek: day, startTime: start, endTime: end });
    }
  }
  return slots;
})();

export class TimetableService implements ITimetableService {
  constructor(
    private readonly repo: ITimetableRepository,
    private readonly roomRepo: Pick<IResourceBookingRepository, "findRoomsByFaculty">,
    private readonly assistantRepo: Pick<IAssistantRepository, "findById">,
    private readonly subjectRepo: Pick<ISubjectBaseRepository, "findById">,
    private readonly studyProgramRepo: Pick<IStudyProgramRepository, "findById">,
    private readonly mailClient: TimetableMailClient,
    private readonly logger: ILogger,
  ) {}

  // ── Versions ─────────────────────────────────────────────────────────────

  listVersions(facultyId: number): Promise<Result<TimetableVersionDto[]>> {
    return this.repo.findVersionsByFaculty(facultyId);
  }

  private async assertVersionInFaculty(versionId: number, facultyId: number): Promise<Result<TimetableVersionDto>> {
    const versionResult = await this.repo.findVersionById(versionId);
    if (!versionResult.ok) return versionResult;
    if (versionResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
    return versionResult;
  }

  async getVersion(facultyId: number, versionId: number): Promise<Result<TimetableVersionDto>> {
    return this.assertVersionInFaculty(versionId, facultyId);
  }

  private roomTypeMatches(sessionType: string, roomType: string): boolean {
    return (COMPATIBLE_ROOM_TYPES[sessionType] ?? []).includes(roomType);
  }

  /** Rejects a roomId/instructorIds combination that references another faculty's room or instructor. */
  private async assertRoomAndInstructorsInFaculty(
    facultyId: number,
    roomId: number | null | undefined,
    instructorIds: number[],
  ): Promise<Result<void>> {
    if (roomId != null) {
      const roomsResult = await this.roomRepo.findRoomsByFaculty(facultyId);
      if (!roomsResult.ok) return roomsResult;
      if (!roomsResult.value.some((r) => r.id === roomId)) return ErrCode(MessageCode.ROOM_NOT_FOUND);
    }
    for (const instructorId of instructorIds) {
      const assistantResult = await this.assistantRepo.findById(instructorId);
      if (!assistantResult.ok) return assistantResult;
      if (assistantResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_INSTRUCTOR_NOT_FOUND);
    }
    return { ok: true, value: undefined };
  }

  /**
   * Best-effort greedy assignment: for each (subject, sessionType, group) requirement, walk
   * `CANDIDATE_SLOTS` in order and take the first slot where a type-compatible, capacity-
   * sufficient room AND at least one requested instructor are both free (no double-booking
   * within the entries assembled so far in this pass). Not a constraint solver — a usable
   * "good first draft" is the explicit target; unassignable requirements are skipped (left for
   * manual FM placement) rather than failing the whole generation.
   */
  async generateVersion(facultyId: number, userId: number, data: GenerateVersionInput): Promise<Result<TimetableVersionDto>> {
    const roomsResult = await this.roomRepo.findRoomsByFaculty(facultyId);
    if (!roomsResult.ok) return roomsResult;
    const activeRooms = roomsResult.value.filter((r) => r.isActive);

    const versionResult = await this.repo.createVersion({
      facultyId,
      studyProgramId: data.studyProgramId,
      semester: data.semester,
      academicYear: data.academicYear,
      label: data.label ?? "",
      status: "draft",
      createdByUserId: userId,
      generatedAt: new Date(),
    });
    if (!versionResult.ok) return versionResult;
    const version = versionResult.value;

    // Local-only occupancy tracker for this generation pass (roomId/instructorId -> taken slots),
    // avoids a DB round trip per candidate slot while assigning many entries in one call.
    type Occupied = { dayOfWeek: number; startTime: string; endTime: string }[];
    const roomOccupancy = new Map<number, Occupied>();
    const instructorOccupancy = new Map<number, Occupied>();

    const overlaps = (a: Occupied, slot: { dayOfWeek: number; startTime: string; endTime: string }): boolean =>
      a.some((o) => o.dayOfWeek === slot.dayOfWeek && o.startTime < slot.endTime && o.endTime > slot.startTime);

    for (const requirement of data.requirements) {
      for (let g = 0; g < requirement.groupCount; g++) {
        const instructorId = requirement.instructorIds.length > 0
          ? requirement.instructorIds[g % requirement.instructorIds.length]
          : undefined;

        const candidateRooms = activeRooms.filter((r) =>
          this.roomTypeMatches(requirement.sessionType, r.roomType) &&
          (requirement.expectedStudents == null || r.capacity == null || r.capacity >= requirement.expectedStudents));

        let placed = false;
        for (const slot of CANDIDATE_SLOTS) {
          const room = candidateRooms.find((r) => !overlaps(roomOccupancy.get(r.id) ?? [], slot));
          if (!room) continue;
          if (instructorId != null && overlaps(instructorOccupancy.get(instructorId) ?? [], slot)) continue;

          const entryResult = await this.repo.createEntry({
            versionId: version.id,
            subjectId: requirement.subjectId,
            roomId: room.id,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            sessionType: requirement.sessionType,
            groupLabel: requirement.groupCount > 1 ? String(g + 1) : "",
            parityWeek: "all",
            instructorIds: instructorId != null ? [instructorId] : [],
          });
          if (!entryResult.ok) continue;

          roomOccupancy.set(room.id, [...(roomOccupancy.get(room.id) ?? []), slot]);
          if (instructorId != null) {
            instructorOccupancy.set(instructorId, [...(instructorOccupancy.get(instructorId) ?? []), slot]);
          }
          placed = true;
          break;
        }
        if (!placed) {
          this.logger.warn("Timetable generation: could not place a requirement group (left for manual FM placement)", {
            versionId: version.id, subjectId: requirement.subjectId, sessionType: requirement.sessionType, group: g,
          });
        }
      }
    }

    return this.repo.findVersionById(version.id);
  }

  async publishVersion(facultyId: number, versionId: number): Promise<Result<TimetableVersionDto>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;
    return this.repo.publishVersion(versionId);
  }

  async deleteVersion(facultyId: number, versionId: number): Promise<Result<boolean>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;
    return this.repo.deleteVersion(versionId, facultyId);
  }

  // ── Entries ──────────────────────────────────────────────────────────────

  async listEntries(facultyId: number, versionId: number): Promise<Result<TimetableEntryDto[]>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;
    return this.repo.findEntriesByVersion(versionId);
  }

  private async checkCollision(
    versionId: number,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    parityWeek: TimetableParityWeek,
    roomId: number | null | undefined,
    instructorIds: number[],
    excludeEntryId?: number,
  ): Promise<Result<void>> {
    const collisionResult = await this.repo.findCollidingEntries({
      versionId, dayOfWeek, startTime, endTime, parityWeek,
      roomId: roomId ?? undefined,
      instructorIds,
      excludeEntryId,
    });
    if (!collisionResult.ok) return collisionResult;
    if (collisionResult.value.length > 0) return ErrCode(MessageCode.TIMETABLE_ENTRY_COLLISION);
    return { ok: true, value: undefined };
  }

  async createEntry(facultyId: number, userId: number, versionId: number, data: CreateEntryInput): Promise<Result<TimetableEntryDto>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    const parityWeek = data.parityWeek ?? "all";
    const collisionResult = await this.checkCollision(versionId, data.dayOfWeek, data.startTime, data.endTime, parityWeek, data.roomId, data.instructorIds);
    if (!collisionResult.ok) return collisionResult;

    const created = await this.repo.createEntry({ ...data, versionId, parityWeek });
    if (!created.ok) return created;

    if (versionResult.value.status === "published") {
      await this.recordHistory(versionId, userId, `Dodat termin: ${data.groupLabel || "predmet #" + data.subjectId}`);
    }
    return created;
  }

  async updateEntry(facultyId: number, userId: number, entryId: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>> {
    const entryResult = await this.repo.findEntryById(entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    const dayOfWeek = data.dayOfWeek ?? entryResult.value.dayOfWeek;
    const startTime = data.startTime ?? entryResult.value.startTime;
    const endTime = data.endTime ?? entryResult.value.endTime;
    const parityWeek = data.parityWeek ?? entryResult.value.parityWeek;
    const roomId = data.roomId !== undefined ? data.roomId : entryResult.value.roomId;
    const instructorIds = data.instructorIds ?? entryResult.value.instructorIds;

    // The Zod schema only cross-validates startTime/endTime when BOTH are present in the same
    // PATCH body — a partial update (e.g. only startTime) merged against the existing entry could
    // otherwise persist an inverted interval, which would also corrupt the collision-check SQL
    // (`lt(startTime, endTime) AND gt(endTime, startTime)` assumes a normalized interval).
    if (endTime <= startTime) return ErrCode(MessageCode.TIMETABLE_INVALID_TIME_RANGE);

    const scopeResult = await this.assertRoomAndInstructorsInFaculty(facultyId, roomId, instructorIds);
    if (!scopeResult.ok) return scopeResult;

    const collisionResult = await this.checkCollision(entryResult.value.versionId, dayOfWeek, startTime, endTime, parityWeek, roomId, instructorIds, entryId);
    if (!collisionResult.ok) return collisionResult;

    const updated = await this.repo.updateEntry(entryId, data);
    if (!updated.ok) return updated;

    if (versionResult.value.status === "published") {
      await this.recordHistory(entryResult.value.versionId, userId, `Izmenjen termin: ${updated.value.groupLabel || "predmet #" + updated.value.subjectId}`);
    }
    return updated;
  }

  async deleteEntry(facultyId: number, userId: number, entryId: number): Promise<Result<boolean>> {
    const entryResult = await this.repo.findEntryById(entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    const deleted = await this.repo.deleteEntry(entryId);
    if (!deleted.ok) return deleted;

    if (versionResult.value.status === "published") {
      await this.recordHistory(entryResult.value.versionId, userId, `Obrisan termin: ${entryResult.value.groupLabel || "predmet #" + entryResult.value.subjectId}`);
    }
    return deleted;
  }

  async listHistory(facultyId: number, versionId: number): Promise<Result<TimetableVersionHistoryDto[]>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;
    return this.repo.findHistoryForVersion(versionId);
  }

  private async recordHistory(versionId: number, userId: number, summary: string): Promise<void> {
    const entriesResult = await this.repo.findEntriesByVersion(versionId);
    const snapshot = entriesResult.ok ? entriesResult.value : [];
    await this.repo.appendHistory(versionId, userId, summary, snapshot).catch((err) =>
      this.logger.error("Failed to write timetable version history", { err, versionId }));
  }

  // ── Personal (assistant) view ────────────────────────────────────────────

  /** Resolves subject/room/instructor display names for a batch of entries (shared by `myTimetable` and `buildPdfRows`). */
  private async resolveEntryNames(facultyId: number, entries: TimetableEntryDto[]): Promise<TimetableEntryWithNamesDto[]> {
    const roomsResult = await this.roomRepo.findRoomsByFaculty(facultyId);
    const roomById = new Map((roomsResult.ok ? roomsResult.value : []).map((r) => [r.id, r.name]));

    const subjectNameCache = new Map<number, string>();
    const instructorNameCache = new Map<number, string>();

    const result: TimetableEntryWithNamesDto[] = [];
    for (const entry of entries) {
      if (!subjectNameCache.has(entry.subjectId)) {
        const subjectResult = await this.subjectRepo.findById(entry.subjectId);
        subjectNameCache.set(entry.subjectId, subjectResult.ok && subjectResult.value ? subjectResult.value.name : `#${entry.subjectId}`);
      }

      const instructorNames: string[] = [];
      for (const instructorId of entry.instructorIds) {
        if (!instructorNameCache.has(instructorId)) {
          const assistantResult = await this.assistantRepo.findById(instructorId);
          instructorNameCache.set(instructorId, assistantResult.ok ? `${assistantResult.value.firstName} ${assistantResult.value.lastName}`.trim() : `#${instructorId}`);
        }
        instructorNames.push(instructorNameCache.get(instructorId)!);
      }

      result.push({
        ...entry,
        subjectName: subjectNameCache.get(entry.subjectId)!,
        roomName: entry.roomId != null ? (roomById.get(entry.roomId) ?? null) : null,
        instructorNames,
      });
    }
    return result;
  }

  async myTimetable(facultyId: number, assistantId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>> {
    const publishedResult = await this.repo.findPublishedVersion(facultyId, studyProgramId, semester, academicYear);
    if (!publishedResult.ok) return publishedResult;
    if (!publishedResult.value) return ErrCode(MessageCode.TIMETABLE_NO_PUBLISHED_VERSION);

    const entriesResult = await this.repo.findEntriesForInstructor(assistantId, publishedResult.value.id);
    if (!entriesResult.ok) return entriesResult;

    return { ok: true, value: await this.resolveEntryNames(facultyId, entriesResult.value) };
  }

  // ── Change requests ──────────────────────────────────────────────────────

  async submitChangeRequest(userId: number, facultyId: number, data: SubmitChangeRequestInput): Promise<Result<TimetableChangeRequestDto>> {
    const entryResult = await this.repo.findEntryById(data.entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    if (!entryResult.value.instructorIds.includes(userId)) {
      return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_FORBIDDEN);
    }

    return this.repo.createChangeRequest({
      entryId: data.entryId,
      requestedByUserId: userId,
      requestedByRole: "assistant",
      changeType: data.changeType,
      proposedInstructorId: data.proposedInstructorId,
      proposedRoomId: data.proposedRoomId,
      proposedDayOfWeek: data.proposedDayOfWeek,
      proposedStartTime: data.proposedStartTime,
      proposedEndTime: data.proposedEndTime,
      reason: data.reason,
    });
  }

  listPendingChangeRequests(facultyId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    return this.repo.findPendingChangeRequestsForFaculty(facultyId);
  }

  listMyChangeRequests(userId: number): Promise<Result<TimetableChangeRequestDto[]>> {
    return this.repo.findChangeRequestsForUser(userId);
  }

  /** Resolves the entry+faculty for a change request and validates faculty ownership. */
  private async assertChangeRequestInFaculty(requestId: number, facultyId: number): Promise<Result<{ request: TimetableChangeRequestDto; entry: TimetableEntryDto }>> {
    const requestResult = await this.repo.findChangeRequestById(requestId);
    if (!requestResult.ok) return requestResult;
    const entryResult = await this.repo.findEntryById(requestResult.value.entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return Err(versionResult.error, versionResult.statusCode);
    return { ok: true, value: { request: requestResult.value, entry: entryResult.value } };
  }

  private async notifyRequester(userId: number, kind: "approved" | "rejected", subjectId: number, changeType: string, decisionNote?: string): Promise<void> {
    const assistantResult = await this.assistantRepo.findById(userId);
    if (!assistantResult.ok || !assistantResult.value.email) return;
    const subjectResult = await this.subjectRepo.findById(subjectId);
    const subjectName = subjectResult.ok && subjectResult.value ? subjectResult.value.name : `#${subjectId}`;
    await this.mailClient
      .sendChangeNotice(assistantResult.value.email, kind, subjectName, changeType, decisionNote)
      .catch((err) => this.logger.error("Failed to send timetable change notice", { err }));
  }

  async approveChangeRequest(facultyId: number, userId: number, requestId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>> {
    const found = await this.assertChangeRequestInFaculty(requestId, facultyId);
    if (!found.ok) return found;
    const { request, entry } = found.value;
    if (request.status !== "pending") return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_PENDING);

    const dayOfWeek = request.proposedDayOfWeek ?? entry.dayOfWeek;
    const startTime = request.proposedStartTime ?? entry.startTime;
    const endTime = request.proposedEndTime ?? entry.endTime;
    const roomId = request.changeType === "change_room" && request.proposedRoomId != null ? request.proposedRoomId : entry.roomId;
    let instructorIds = entry.instructorIds;
    if (request.changeType === "swap_instructor" && request.proposedInstructorId != null) {
      instructorIds = entry.instructorIds.filter((id) => id !== request.requestedByUserId).concat(request.proposedInstructorId);
    }

    if (request.changeType === "cancel_entry") {
      const deleted = await this.repo.deleteEntry(entry.id);
      if (!deleted.ok) return deleted;
    } else {
      const scopeResult = await this.assertRoomAndInstructorsInFaculty(facultyId, roomId, instructorIds);
      if (!scopeResult.ok) return scopeResult;

      const collisionResult = await this.checkCollision(entry.versionId, dayOfWeek, startTime, endTime, entry.parityWeek, roomId, instructorIds, entry.id);
      if (!collisionResult.ok) return collisionResult;

      const updated = await this.repo.updateEntry(entry.id, { dayOfWeek, startTime, endTime, roomId, instructorIds });
      if (!updated.ok) return updated;
    }

    const decided = await this.repo.decideChangeRequest(requestId, "approved", userId, decisionNote);
    if (!decided.ok) return decided;

    await this.recordHistory(entry.versionId, userId, `Odobren zahtev za izmenu (${request.changeType}) za predmet #${entry.subjectId}`);
    await this.notifyRequester(request.requestedByUserId, "approved", entry.subjectId, request.changeType, decisionNote);

    return decided;
  }

  async rejectChangeRequest(facultyId: number, userId: number, requestId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>> {
    const found = await this.assertChangeRequestInFaculty(requestId, facultyId);
    if (!found.ok) return found;
    const { request, entry } = found.value;
    if (request.status !== "pending") return ErrCode(MessageCode.TIMETABLE_CHANGE_REQUEST_NOT_PENDING);

    const decided = await this.repo.decideChangeRequest(requestId, "rejected", userId, decisionNote);
    if (!decided.ok) return decided;

    await this.notifyRequester(request.requestedByUserId, "rejected", entry.subjectId, request.changeType, decisionNote);
    return decided;
  }

  // ── PDF export ───────────────────────────────────────────────────────────

  async buildPdfRows(facultyId: number, versionId: number): Promise<Result<{ version: TimetableVersionDto; studyProgramLabel: string; rows: TimetablePdfRow[] }>> {
    const versionResult = await this.assertVersionInFaculty(versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    const entriesResult = await this.repo.findEntriesByVersion(versionId);
    if (!entriesResult.ok) return entriesResult;

    const studyProgramResult = await this.studyProgramRepo.findById(versionResult.value.studyProgramId);
    const studyProgramLabel = studyProgramResult.ok && studyProgramResult.value
      ? studyProgramResult.value.name
      : `#${versionResult.value.studyProgramId}`;

    const enriched = await this.resolveEntryNames(facultyId, entriesResult.value);
    const rows: TimetablePdfRow[] = enriched.map((entry) => ({
      dayOfWeek: entry.dayOfWeek,
      groupLabel: entry.groupLabel,
      startTime: entry.startTime,
      endTime: entry.endTime,
      roomName: entry.roomName ?? "",
      sessionType: entry.sessionType,
      subjectName: entry.subjectName,
      instructorNames: entry.instructorNames.join(", "),
    }));

    return { ok: true, value: { version: versionResult.value, studyProgramLabel, rows } };
  }
}
