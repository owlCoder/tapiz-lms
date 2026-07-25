import type {
  RoomAvailabilityDto,
  StudentGroupDto,
  TeacherAvailabilityDto,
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
  CreateRoomAvailabilityInput,
  CreateStudentGroupInput,
  CreateTeacherAvailabilityInput,
  GenerateVersionInput,
  GenerateVersionResult,
  ITimetableService,
  SubmitChangeRequestInput,
  TimetablePdfRow,
  UpdateStudentGroupInput,
} from "../../../Domain/services/timetable/ITimetableService";
import { Err, ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { TIMETABLE_SOLVER_TIME_LIMIT_MS } from "../../../shared/config";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { TimetableMailClient } from "./TimetableMailClient";
import type { TimetableOptimizer, SolverActivity } from "./solver/TimetableOptimizer";
import { DEFAULT_OBJECTIVE_WEIGHTS } from "./solver/TimetableOptimizer";
import { buildCandidateSlots, generateCandidates } from "./solver/candidateGeneration";
import { runStaticDiagnostics, buildFallbackDiagnostic } from "./solver/diagnostics";
import { validateSolverResult } from "./solver/validateResult";
import { expandWorkloadToRequirements } from "./solver/workloadExpansion";
import { applyLockedPlacements } from "./solver/lockedPlacements";

/**
 * Block length assumed for a requirement declared manually (no fond stated). Two school hours is
 * the most common block in FTN's published schedules (2x45min + one 15min break = 105 minutes).
 */
const DEFAULT_SESSION_SCHOOL_HOURS = 2;

export class TimetableService implements ITimetableService {
  constructor(
    private readonly repo: ITimetableRepository,
    private readonly roomRepo: Pick<IResourceBookingRepository, "findRoomsByFaculty">,
    private readonly assistantRepo: Pick<IAssistantRepository, "findById" | "findByFaculty">,
    private readonly subjectRepo: Pick<ISubjectBaseRepository, "findById" | "findByFaculty">,
    private readonly studyProgramRepo: Pick<IStudyProgramRepository, "findById">,
    private readonly mailClient: TimetableMailClient,
    private readonly optimizer: TimetableOptimizer,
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
    if (instructorIds.length > 0) {
      // One faculty-scoped read instead of a `findById` per instructor: `generateVersion` passes
      // the deduped instructor set for the whole request, which was one round-trip each.
      const facultyAssistants = await this.assistantRepo.findByFaculty(facultyId);
      if (!facultyAssistants.ok) return facultyAssistants;
      const allowed = new Set(facultyAssistants.value.map((a) => a.id));
      if (instructorIds.some((id) => !allowed.has(id))) return ErrCode(MessageCode.TIMETABLE_INSTRUCTOR_NOT_FOUND);
    }
    return { ok: true, value: undefined };
  }

  /**
   * MILP-optimized assignment. Builds one `SolverActivity` per (subject, sessionType, group)
   * occurrence, generates pruned candidates (room type/capacity, teacher/room availability),
   * re-imposes the locked entries of `data.basedOnVersionId` (when given) as fixed placements so
   * an FM's pinned slots survive a re-solve, solves via HiGHS bounded by a time limit,
   * independently re-validates the result, then persists everything in one transaction-equivalent
   * pass. On infeasible, returns diagnostics and creates nothing — no partial/broken draft is
   * ever left behind.
   */
  async generateVersion(facultyId: number, userId: number, data: GenerateVersionInput): Promise<Result<GenerateVersionResult>> {
    // Expand any fond-časova-driven subjects into GenerateRequirements before anything else —
    // the rest of this method never needs to know a requirement originated from a workload.
    const expandedRequirements: typeof data.requirements = [...data.requirements];
    // Subjects are resolved through the faculty-scoped listing, not `findById` (which is unscoped):
    // `workloads[].subjectId` comes straight off the request body, so an unscoped lookup would let a
    // caller drive their own generation from another faculty's `weeklyHours`.
    const facultySubjectsResult = await this.subjectRepo.findByFaculty(facultyId);
    if (!facultySubjectsResult.ok) return facultySubjectsResult;
    const subjectsInFacultyById = new Map(facultySubjectsResult.value.map((s) => [s.id, s]));
    for (const workload of data.workloads ?? []) {
      const subject = subjectsInFacultyById.get(workload.subjectId);
      if (!subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
      expandedRequirements.push(...expandWorkloadToRequirements({
        subjectId: workload.subjectId,
        weeklyHours: subject.weeklyHours,
        studentCount: workload.studentCount,
        instructorIds: workload.instructorIds,
        studentGroupId: workload.studentGroupId,
      }));
    }

    const roomsResult = await this.roomRepo.findRoomsByFaculty(facultyId);
    if (!roomsResult.ok) return roomsResult;
    const activeRooms = roomsResult.value.filter((r) => r.isActive);

    const allInstructorIds = [...new Set(expandedRequirements.flatMap((r) => r.instructorIds))];
    // Same guard `updateEntry`/`approveChangeRequest` apply: instructor ids arrive from the request
    // body and end up on persisted entries, so reject another faculty's staff before generating.
    const instructorScopeResult = await this.assertRoomAndInstructorsInFaculty(facultyId, null, allInstructorIds);
    if (!instructorScopeResult.ok) return instructorScopeResult;

    const teacherAvailabilityResult = await this.repo.findTeacherAvailabilityForAssistants(allInstructorIds);
    if (!teacherAvailabilityResult.ok) return teacherAvailabilityResult;
    const roomAvailabilityResult = await this.repo.findRoomAvailabilityForRooms(activeRooms.map((r) => r.id));
    if (!roomAvailabilityResult.ok) return roomAvailabilityResult;

    // Group-hierarchy sets, resolved once per referenced studentGroupId (ancestors+descendants).
    const groupIds = [...new Set(expandedRequirements.map((r) => r.studentGroupId).filter((id): id is number => id != null))];
    const groupHierarchy = new Map<number, number[]>();
    const groupAncestors = new Map<number, number[]>();
    const relationsResult = await this.repo.findGroupRelationsMany(groupIds, facultyId);
    if (relationsResult.ok) {
      for (const [groupId, relations] of relationsResult.value) {
        groupHierarchy.set(groupId, relations.hierarchyIds);
        groupAncestors.set(groupId, relations.ancestorIds);
      }
    }

    // Build one SolverActivity per (requirement, group index).
    //
    // The requirement's own index is part of `occurrenceId`. Keying only on
    // (subject, sessionType, group) collides whenever the same subject arrives twice — most easily
    // when the FM declares it manually *and* it expands out of `workloads` — and duplicate
    // occurrence ids produce duplicate candidate ids, which HiGHS rejects as a malformed model
    // (`Highs_readModel failed`) rather than as an infeasible one.
    const activities: SolverActivity[] = [];
    for (const [requirementIndex, requirement] of expandedRequirements.entries()) {
      for (let g = 0; g < requirement.groupCount; g++) {
        const instructorId = requirement.instructorIds.length > 0
          ? requirement.instructorIds[g % requirement.instructorIds.length]
          : undefined;
        activities.push({
          occurrenceId: `${requirementIndex}-${requirement.subjectId}-${requirement.sessionType}-${g}`,
          subjectId: requirement.subjectId,
          sessionType: requirement.sessionType,
          schoolHours: requirement.schoolHours ?? DEFAULT_SESSION_SCHOOL_HOURS,
          groupLabel: requirement.groupCount > 1 ? String(g + 1) : "",
          instructorIds: instructorId != null ? [instructorId] : [],
          requiredCapacity: requirement.expectedStudents,
          studentGroupId: requirement.studentGroupId,
          groupHierarchyIds: requirement.studentGroupId != null ? groupHierarchy.get(requirement.studentGroupId) : undefined,
          ancestorGroupIds: requirement.studentGroupId != null ? groupAncestors.get(requirement.studentGroupId) : undefined,
        });
      }
    }

    // Generate a slot family per distinct block length actually required, so each activity has
    // matching-duration slots to choose from without inflating the model with unused variants.
    const schoolHoursVariants = activities.map((a) => a.schoolHours);
    const baseSlots = buildCandidateSlots(data.includeSaturday ?? false, schoolHoursVariants);

    // Carry over the FM's pinned placements. Without this the whole locking mechanism below
    // (`generateCandidates`'s fixed-candidate branch, `validateSolverResult`'s LOCKED_ENTRY_MOVED
    // check, `diagnostics`' locked-collision report) is unreachable, and a regenerate silently
    // discards every lock the FM set.
    let lockedEntries: TimetableEntryDto[] = [];
    if (data.basedOnVersionId != null) {
      const baseVersionResult = await this.assertVersionInFaculty(data.basedOnVersionId, facultyId);
      if (!baseVersionResult.ok) return baseVersionResult;
      const base = baseVersionResult.value;
      // Same faculty isn't enough: two programs can share a subject, so a base version from another
      // program/semester/year would import locks into a schedule they were never placed on.
      if (base.studyProgramId !== data.studyProgramId
        || base.semester !== data.semester
        || base.academicYear !== data.academicYear) {
        return ErrCode(MessageCode.TIMETABLE_VERSION_NOT_FOUND);
      }
      const baseEntriesResult = await this.repo.findEntriesByVersion(data.basedOnVersionId);
      if (!baseEntriesResult.ok) return baseEntriesResult;
      lockedEntries = baseEntriesResult.value.filter((e) => e.isLocked);
    }

    const { activities: solverActivities, slots, lockedByOccurrence, unappliedLocks } = applyLockedPlacements(
      activities,
      baseSlots,
      lockedEntries,
    );
    if (unappliedLocks.length > 0) {
      // The requirements changed since those locks were placed, so they cannot be honored. Warn
      // rather than fail: the rest of the schedule is still generated with the locks that do match.
      // The count also reaches the caller in the result, so the FM isn't told "generated" while
      // some of their pins were quietly dropped.
      this.logger.warn("Locked entries could not be applied to this request", {
        basedOnVersionId: data.basedOnVersionId,
        unappliedLocks,
      });
    }

    const { candidates, unplaceable } = generateCandidates({
      slots,
      activities: solverActivities,
      rooms: activeRooms,
      teacherAvailability: teacherAvailabilityResult.value,
      roomAvailability: roomAvailabilityResult.value,
      weights: DEFAULT_OBJECTIVE_WEIGHTS,
    });

    const staticDiagnostics = runStaticDiagnostics(solverActivities, unplaceable);
    if (staticDiagnostics.length > 0) {
      return Ok({ status: "infeasible", diagnostics: staticDiagnostics });
    }

    const solverResult = await this.optimizer.solve(
      { slots, activities: solverActivities, candidates, weights: DEFAULT_OBJECTIVE_WEIGHTS },
      { timeLimitMs: data.solverTimeLimitMs ?? TIMETABLE_SOLVER_TIME_LIMIT_MS },
    );

    if (solverResult.status === "infeasible") {
      return Ok({ status: "infeasible", diagnostics: buildFallbackDiagnostic() });
    }
    if (solverResult.status === "error") {
      // `cause` holds the raw HiGHS status / exception text; `diagnostics` is what the FM sees.
      this.logger.error("Timetable solver returned an error", { cause: solverResult.cause, diagnostics: solverResult.diagnostics });
      return Ok({ status: "infeasible", diagnostics: solverResult.diagnostics });
    }

    const validationFailures = validateSolverResult(solverActivities, candidates, solverResult.assignments, groupHierarchy, slots);
    if (validationFailures.length > 0) {
      this.logger.error("Timetable solver result failed independent validation — discarding", { validationFailures });
      return Ok({
        status: "infeasible",
        diagnostics: validationFailures.map((f) => ({ code: f.code, message: f.message, entityIds: [], suggestions: [] })),
      });
    }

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

    const activityByOccurrence = new Map(solverActivities.map((a) => [a.occurrenceId, a]));
    const slotById = new Map(slots.map((s) => [s.id, s]));
    const entriesToCreate = solverResult.assignments.flatMap((assignment) => {
      const activity = activityByOccurrence.get(assignment.occurrenceId);
      const slot = slotById.get(assignment.slotId);
      if (!activity || !slot) return [];
      const carriedLock = lockedByOccurrence.get(activity.occurrenceId);
      return [{
        versionId: version.id,
        subjectId: activity.subjectId,
        roomId: assignment.roomId,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        sessionType: activity.sessionType,
        groupLabel: activity.groupLabel,
        parityWeek: "all" as const,
        instructorIds: activity.instructorIds,
        studentGroupId: activity.studentGroupId,
        // A carried-over lock stays locked in the new draft, otherwise the FM would have to
        // re-pin every entry after each regenerate for the lock to mean anything next time.
        // Its original author/timestamp travel with it — a regenerate is not a re-pin.
        isLocked: carriedLock != null,
        lockedByUserId: carriedLock?.lockedByUserId ?? null,
        lockedAt: carriedLock?.lockedAt ?? null,
        // Persisted so the *next* regenerate can match this lock without re-deriving a key.
        occurrenceKey: activity.occurrenceId,
      }];
    });

    // One bulk insert rather than 3 round trips per entry — a full semester otherwise spends more
    // time on sequential inserts than on solving. A write failure now aborts instead of logging and
    // reporting success: the previous per-entry loop could return `status: "generated"` for a
    // half-written draft, which the UI shows as a complete schedule.
    const insertedResult = await this.repo.createEntriesBulk(entriesToCreate);
    if (!insertedResult.ok) {
      this.logger.error("Failed to persist solver-generated entries — discarding draft version", { versionId: version.id });
      await this.repo.deleteVersion(version.id, facultyId);
      return insertedResult;
    }

    const finalVersion = await this.repo.findVersionById(version.id);
    if (!finalVersion.ok) return finalVersion;
    return Ok({ status: "generated", version: finalVersion.value, unappliedLockCount: unappliedLocks.length });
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

    // The version being in-faculty does not make the *body's* room/instructors in-faculty; without
    // this, an entry could book another faculty's room or assistant (collision checks are scoped to
    // versionId, so the owning faculty would never see the conflict). Mirrors `updateEntry`.
    const scopeResult = await this.assertRoomAndInstructorsInFaculty(facultyId, data.roomId, data.instructorIds);
    if (!scopeResult.ok) return scopeResult;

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

    if (entryResult.value.isLocked) return ErrCode(MessageCode.TIMETABLE_ENTRY_LOCKED);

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
    if (entryResult.value.isLocked) return ErrCode(MessageCode.TIMETABLE_ENTRY_LOCKED);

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

  async setEntryLock(facultyId: number, userId: number, entryId: number, locked: boolean): Promise<Result<TimetableEntryDto>> {
    const entryResult = await this.repo.findEntryById(entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return versionResult;
    return this.repo.setEntryLock(entryId, locked, locked ? userId : null);
  }

  async checkEntryConflicts(
    facultyId: number,
    entryId: number,
    data: { dayOfWeek: number; startTime: string; endTime: string; roomId?: number | null; instructorIds?: number[] },
  ): Promise<Result<TimetableEntryDto[]>> {
    const entryResult = await this.repo.findEntryById(entryId);
    if (!entryResult.ok) return entryResult;
    const versionResult = await this.assertVersionInFaculty(entryResult.value.versionId, facultyId);
    if (!versionResult.ok) return versionResult;

    return this.repo.findCollidingEntries({
      versionId: entryResult.value.versionId,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      parityWeek: entryResult.value.parityWeek,
      roomId: data.roomId !== undefined ? data.roomId : entryResult.value.roomId,
      instructorIds: data.instructorIds ?? entryResult.value.instructorIds,
      excludeEntryId: entryId,
    });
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
    // Three faculty-scoped batch reads instead of one query per distinct subject/instructor: this
    // runs on every `myTimetable` load and PDF export, where a real semester's entries reference
    // dozens of subjects and instructors. The per-id loop issued them sequentially, so latency grew
    // with the timetable's size while holding the single pooled DB connection (see apps/api's
    // Vercel Serverless Constraints). Faculty scoping is also what keeps another faculty's names
    // from ever resolving here.
    const [roomsResult, subjectsResult, assistantsResult] = await Promise.all([
      this.roomRepo.findRoomsByFaculty(facultyId),
      this.subjectRepo.findByFaculty(facultyId),
      this.assistantRepo.findByFaculty(facultyId),
    ]);
    const roomById = new Map((roomsResult.ok ? roomsResult.value : []).map((r) => [r.id, r.name]));
    const subjectNameById = new Map((subjectsResult.ok ? subjectsResult.value : []).map((s) => [s.id, s.name]));
    const instructorNameById = new Map(
      (assistantsResult.ok ? assistantsResult.value : []).map((a) => [a.id, `${a.firstName} ${a.lastName}`.trim()]),
    );

    return entries.map((entry) => ({
      ...entry,
      subjectName: subjectNameById.get(entry.subjectId) ?? `#${entry.subjectId}`,
      roomName: entry.roomId != null ? (roomById.get(entry.roomId) ?? null) : null,
      instructorNames: entry.instructorIds.map((id) => instructorNameById.get(id) ?? `#${id}`),
    }));
  }

  async myTimetable(facultyId: number, assistantId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>> {
    const publishedResult = await this.repo.findPublishedVersion(facultyId, studyProgramId, semester, academicYear);
    if (!publishedResult.ok) return publishedResult;
    if (!publishedResult.value) return ErrCode(MessageCode.TIMETABLE_NO_PUBLISHED_VERSION);

    const entriesResult = await this.repo.findEntriesForInstructor(assistantId, publishedResult.value.id);
    if (!entriesResult.ok) return entriesResult;

    return { ok: true, value: await this.resolveEntryNames(facultyId, entriesResult.value) };
  }

  /**
   * Zero-click default for "My Timetable": all of this assistant's entries across every
   * published version in the faculty for one academic year, regardless of study program/semester
   * (an assistant may teach across several at once). Never errors on "nothing found" — an empty
   * array is a legitimate, common result (e.g. new assistant, no published version yet), unlike
   * `myTimetable`'s single-tuple lookup which treats a missing version as an error condition.
   */
  async myTimetableForYear(facultyId: number, assistantId: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>> {
    const entriesResult = await this.repo.findEntriesForInstructorInFacultyYear(assistantId, facultyId, academicYear);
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

  // ── Student groups ────────────────────────────────────────────────────────

  listStudentGroups(facultyId: number): Promise<Result<StudentGroupDto[]>> {
    return this.repo.findStudentGroupsByFaculty(facultyId);
  }

  createStudentGroup(facultyId: number, data: CreateStudentGroupInput): Promise<Result<StudentGroupDto>> {
    return this.repo.createStudentGroup({ facultyId, ...data });
  }

  private async assertGroupInFaculty(groupId: number, facultyId: number): Promise<Result<StudentGroupDto>> {
    const groupResult = await this.repo.findStudentGroupById(groupId);
    if (!groupResult.ok) return groupResult;
    if (groupResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_GROUP_NOT_FOUND);
    return groupResult;
  }

  async updateStudentGroup(facultyId: number, groupId: number, data: UpdateStudentGroupInput): Promise<Result<StudentGroupDto>> {
    const groupResult = await this.assertGroupInFaculty(groupId, facultyId);
    if (!groupResult.ok) return groupResult;
    return this.repo.updateStudentGroup(groupId, data);
  }

  async deleteStudentGroup(facultyId: number, groupId: number): Promise<Result<boolean>> {
    const groupResult = await this.assertGroupInFaculty(groupId, facultyId);
    if (!groupResult.ok) return groupResult;
    return this.repo.deleteStudentGroup(groupId, facultyId);
  }

  // ── Teacher / room availability ──────────────────────────────────────────

  async listTeacherAvailability(facultyId: number, assistantId: number): Promise<Result<TeacherAvailabilityDto[]>> {
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    if (assistantResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_INSTRUCTOR_NOT_FOUND);
    return this.repo.findTeacherAvailability(assistantId);
  }

  async createTeacherAvailability(facultyId: number, data: CreateTeacherAvailabilityInput): Promise<Result<TeacherAvailabilityDto>> {
    const assistantResult = await this.assistantRepo.findById(data.assistantId);
    if (!assistantResult.ok) return assistantResult;
    if (assistantResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_INSTRUCTOR_NOT_FOUND);
    return this.repo.createTeacherAvailability(data);
  }

  async deleteTeacherAvailability(facultyId: number, assistantId: number, availabilityId: number): Promise<Result<boolean>> {
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    if (assistantResult.value.facultyId !== facultyId) return ErrCode(MessageCode.TIMETABLE_INSTRUCTOR_NOT_FOUND);
    return this.repo.deleteTeacherAvailability(availabilityId, assistantId);
  }

  private async assertRoomInFaculty(roomId: number, facultyId: number): Promise<Result<void>> {
    const roomsResult = await this.roomRepo.findRoomsByFaculty(facultyId);
    if (!roomsResult.ok) return roomsResult;
    if (!roomsResult.value.some((r) => r.id === roomId)) return ErrCode(MessageCode.ROOM_NOT_FOUND);
    return { ok: true, value: undefined };
  }

  async listRoomAvailability(facultyId: number, roomId: number): Promise<Result<RoomAvailabilityDto[]>> {
    const scopeResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!scopeResult.ok) return scopeResult;
    return this.repo.findRoomAvailability(roomId);
  }

  async createRoomAvailability(facultyId: number, data: CreateRoomAvailabilityInput): Promise<Result<RoomAvailabilityDto>> {
    const scopeResult = await this.assertRoomInFaculty(data.roomId, facultyId);
    if (!scopeResult.ok) return scopeResult;
    return this.repo.createRoomAvailability(data);
  }

  async deleteRoomAvailability(facultyId: number, roomId: number, availabilityId: number): Promise<Result<boolean>> {
    const scopeResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!scopeResult.ok) return scopeResult;
    return this.repo.deleteRoomAvailability(availabilityId, roomId);
  }
}
