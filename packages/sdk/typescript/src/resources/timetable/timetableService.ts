import apiClient from "../../client/apiClient";
import { timetableApi } from "../../client/generatedApi";
import { getTapizSdkConfig } from "../../config/sdkConfig";

export type TimetableVersionStatus = "draft" | "published" | "archived";
export type TimetableSessionType = "lecture" | "exercise_computer" | "exercise_auditory" | "other";
export type TimetableParityWeek = "all" | "odd" | "even";
export type TimetableChangeType = "swap_instructor" | "change_room" | "change_time" | "cancel_entry" | "other";
export type TimetableChangeStatus = "pending" | "approved" | "rejected";

export interface TimetableVersionDto {
  id: number;
  facultyId: number;
  studyProgramId: number;
  semester: number;
  academicYear: string;
  status: TimetableVersionStatus;
  label: string;
  generatedAt: string | null;
  publishedAt: string | null;
  createdByUserId: number | null;
  createdAt: string;
}

export interface TimetableEntryDto {
  id: number;
  versionId: number;
  subjectId: number;
  roomId: number | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: TimetableSessionType;
  groupLabel: string;
  parityWeek: TimetableParityWeek;
  note: string;
  instructorIds: number[];
  isLocked: boolean;
  lockedByUserId: number | null;
  lockedAt: string | null;
  /** Solver occurrence this entry came from; empty for hand-created entries. */
  occurrenceKey: string;
  studentGroupId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudentGroupDto {
  id: number;
  facultyId: number;
  studyProgramId: number;
  name: string;
  parentGroupId: number | null;
  studentCount: number | null;
  createdAt: string;
}

export type TeacherAvailabilityKind = "unavailable" | "preferred" | "avoid";

export interface TeacherAvailabilityDto {
  id: number;
  assistantId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  kind: TeacherAvailabilityKind;
  createdAt: string;
}

export interface RoomAvailabilityDto {
  id: number;
  roomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface SolverDiagnostic {
  code: string;
  message: string;
  entityIds: string[];
  suggestions: string[];
}

/** `generateVersion`'s result — either a persisted draft version, or an infeasible report with no version created. */
export type GenerateVersionResult =
  | {
      status: "generated";
      version: TimetableVersionDto;
      /**
       * Locks from `basedOnVersionId` that could not be re-imposed. Non-zero means the new draft is
       * missing slots the faculty manager had pinned, so a plain success message would be wrong.
       */
      unappliedLockCount: number;
      /**
       * Sessions the solver could not fit and deliberately left out. The draft still exists and
       * every placed entry satisfies all hard constraints, but a non-empty list means the schedule
       * is PARTIAL — the UI must surface the shortfall rather than report a clean success.
       */
      unscheduled: UnscheduledSession[];
    }
  | { status: "infeasible"; diagnostics: SolverDiagnostic[] };

/** One session that did not fit into the generated schedule. */
export interface UnscheduledSession {
  /** Solver occurrence key — matches `timetableEntries.occurrenceKey` for placed sessions. */
  occurrenceKey: string;
  subjectId: number;
  sessionType: TimetableSessionType;
  /** Group index for split exercise groups; empty for whole-year (SVI) sessions. */
  groupLabel: string;
}

export interface TimetableChangeRequestDto {
  id: number;
  entryId: number;
  requestedByUserId: number;
  requestedByRole: string;
  changeType: TimetableChangeType;
  proposedInstructorId: number | null;
  proposedRoomId: number | null;
  proposedDayOfWeek: number | null;
  proposedStartTime: string | null;
  proposedEndTime: string | null;
  reason: string;
  status: TimetableChangeStatus;
  decidedByUserId: number | null;
  decidedAt: string | null;
  decisionNote: string;
  createdAt: string;
}

/** `TimetableEntryDto` enriched with display names — used by `myTimetable` since assistants can't call FM-only subject/room lookups. */
export interface TimetableEntryWithNamesDto extends TimetableEntryDto {
  subjectName: string;
  roomName: string | null;
  instructorNames: string[];
}

export interface TimetableVersionHistoryDto {
  id: number;
  versionId: number;
  changedByUserId: number | null;
  changeSummary: string;
  snapshotJson: TimetableEntryDto[];
  createdAt: string;
}

export interface GenerateRequirementInput {
  subjectId: number;
  sessionType: TimetableSessionType;
  groupCount: number;
  schoolHours?: number;
  instructorIds?: number[];
  expectedStudents?: number;
  studentGroupId?: number;
  coSeatedGroupIds?: number[];
  teachingInstructorIds?: number[];
  preferredRoomIds?: number[];
}

/** Fond-časova-driven subject (e.g. 2+2+0) — expanded server-side using the subject's own weeklyHours. */
export interface GenerateWorkloadInput {
  subjectId: number;
  studentCount: number;
  instructorIds?: number[];
  /** The cohort that attends lectures together ("SVI") — typically a year/semester parent group. */
  studentGroupId?: number;
  /**
   * Child groups the cohort splits into for exercises. Each exercise cohort is bound to one of
   * these, so a student's week counts their own exercises rather than every parallel group's. Omit
   * to bind exercises to `studentGroupId` too.
   */
  exerciseGroupIds?: number[];
  groupSizes?: Partial<Record<TimetableSessionType, number>>;
  auditoryGroupsPerSession?: number;
  preferredRoomIds?: number[];
}

export interface GenerateVersionInput {
  studyProgramId: number;
  semester: number;
  academicYear: string;
  label?: string;
  /** Program-level room affinity; other compatible faculty rooms remain available as overflow. */
  preferredRoomIds?: number[];
  requirements?: GenerateRequirementInput[];
  workloads?: GenerateWorkloadInput[];
  solverTimeLimitMs?: number;
  includeSaturday?: boolean;
  /** Regenerate keeping the locked entries of this existing version as fixed placements. */
  basedOnVersionId?: number;
}

export interface FacultySchedulePlanInput {
  studyProgramId: number;
  semester: number;
  label?: string;
  preferredRoomIds?: number[];
  requirements?: GenerateRequirementInput[];
  workloads?: GenerateWorkloadInput[];
}

export interface GenerateFacultyScheduleInput {
  academicYear: string;
  plans: FacultySchedulePlanInput[];
  solverTimeLimitMs?: number;
  includeSaturday?: boolean;
}

export type GenerateFacultyScheduleResult =
  | {
      status: "generated";
      versions: TimetableVersionDto[];
      unscheduled: (UnscheduledSession & { planIndex: number })[];
    }
  | { status: "infeasible"; diagnostics: SolverDiagnostic[] };

export interface CreateEntryInput {
  subjectId: number;
  roomId?: number | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: TimetableSessionType;
  groupLabel?: string;
  parityWeek?: TimetableParityWeek;
  note?: string;
  instructorIds?: number[];
  studentGroupId?: number | null;
}

export interface UpdateEntryInput {
  subjectId?: number;
  roomId?: number | null;
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  sessionType?: TimetableSessionType;
  groupLabel?: string;
  parityWeek?: TimetableParityWeek;
  note?: string;
  instructorIds?: number[];
  studentGroupId?: number | null;
}

export interface ConflictCheckInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomId?: number | null;
  instructorIds?: number[];
}

export interface CreateStudentGroupInput {
  studyProgramId: number;
  name: string;
  parentGroupId?: number | null;
  studentCount?: number | null;
}

export interface UpdateStudentGroupInput {
  name?: string;
  parentGroupId?: number | null;
  studentCount?: number | null;
}

export interface CreateTeacherAvailabilityInput {
  assistantId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  kind?: TeacherAvailabilityKind;
}

export interface CreateRoomAvailabilityInput {
  roomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface SubmitChangeRequestInput {
  entryId: number;
  changeType: TimetableChangeType;
  proposedInstructorId?: number;
  proposedRoomId?: number;
  proposedDayOfWeek?: number;
  proposedStartTime?: string;
  proposedEndTime?: string;
  reason?: string;
}

/**
 * Delegates to the generated `TimetableApi` client (RouteContract pattern, see
 * `apps/api/CLAUDE.md`). Methods unwrap `.data`, matching the `resource-booking`/`office-hours`
 * resource convention. `getVersionPdf` stays on a raw `apiClient` blob request, same pattern as
 * `billingService.downloadPdf` — it's `typescript`-only in `clientTargets`.
 */
export const timetableService = {
  // ── Versions (faculty manager) ──────────────────────────────────────────
  listVersions: () => timetableApi.timetableListVersions().then((r) => r.data as unknown as TimetableVersionDto[]),

  generateVersion: (data: GenerateVersionInput) =>
    timetableApi.timetableGenerateVersion({
      ...data,
      label: data.label ?? "",
      requirements: (data.requirements ?? []).map((req) => ({ ...req, instructorIds: req.instructorIds ?? [] })),
      workloads: (data.workloads ?? []).map((w) => ({ ...w, instructorIds: w.instructorIds ?? [] })),
    } as Parameters<typeof timetableApi.timetableGenerateVersion>[0]).then((r) => r.data as unknown as GenerateVersionResult),

  generateFacultySchedule: (data: GenerateFacultyScheduleInput) =>
    timetableApi.timetableGenerateFacultySchedule({
      ...data,
      plans: data.plans.map((plan) => ({
        ...plan,
        label: plan.label ?? "",
        preferredRoomIds: plan.preferredRoomIds ?? [],
        requirements: (plan.requirements ?? []).map((requirement) => ({
          ...requirement,
          instructorIds: requirement.instructorIds ?? [],
        })),
        workloads: (plan.workloads ?? []).map((workload) => ({
          ...workload,
          instructorIds: workload.instructorIds ?? [],
        })),
      })),
    } as Parameters<typeof timetableApi.timetableGenerateFacultySchedule>[0])
      .then((response) => response.data as unknown as GenerateFacultyScheduleResult),

  publishVersion: (versionId: number) =>
    timetableApi.timetablePublishVersion(versionId).then((r) => r.data as unknown as TimetableVersionDto),

  deleteVersion: (versionId: number) => timetableApi.timetableDeleteVersion(versionId),

  getVersionHistory: (versionId: number) =>
    timetableApi.timetableGetVersionHistory(versionId).then((r) => r.data as unknown as TimetableVersionHistoryDto[]),

  /** Downloads the version's timetable PDF via the browser (auth-protected, same flow as `billingService.downloadPdf`). */
  async downloadVersionPdf(versionId: number, label?: string): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/timetable/versions/${versionId}/pdf`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `raspored-${label ?? versionId}.pdf`);
  },

  /** Downloads the version's weekly per-room occupancy report as a PDF. */
  async downloadRoomOccupancyPdf(versionId: number, label?: string): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(`/timetable/versions/${versionId}/room-occupancy/pdf`, { responseType: "blob" });
    const blob = response.data as Blob;
    await downloads.downloadBlob(blob, `zauzece-ucionica-${label ?? versionId}.pdf`);
  },

  // ── Entries (faculty manager CRUD within a version) ─────────────────────
  listEntries: (versionId: number) =>
    timetableApi.timetableListEntries(versionId).then((r) => r.data as unknown as TimetableEntryDto[]),

  createEntry: (versionId: number, data: CreateEntryInput) =>
    timetableApi.timetableCreateEntry(versionId, {
      ...data,
      roomId: data.roomId ?? undefined,
      groupLabel: data.groupLabel ?? "",
      parityWeek: data.parityWeek ?? "all",
      note: data.note ?? "",
      instructorIds: data.instructorIds ?? [],
    } as Parameters<typeof timetableApi.timetableCreateEntry>[1]).then((r) => r.data as unknown as TimetableEntryDto),

  updateEntry: (entryId: number, data: UpdateEntryInput) =>
    timetableApi.timetableUpdateEntry(entryId, data as Parameters<typeof timetableApi.timetableUpdateEntry>[1])
      .then((r) => r.data as unknown as TimetableEntryDto),

  deleteEntry: (entryId: number) => timetableApi.timetableDeleteEntry(entryId),

  // ── Personal (assistant) view ────────────────────────────────────────────
  myTimetable: (studyProgramId: number, semester: number, academicYear: string) =>
    timetableApi.timetableMyTimetable(studyProgramId, semester, academicYear).then((r) => r.data as unknown as TimetableEntryWithNamesDto[]),
  /** Zero-click default: entries across every published version in the faculty for one academic year, no program/semester picking needed. */
  myTimetableForYear: (academicYear: string) =>
    timetableApi.timetableMyTimetableForYear(academicYear).then((r) => r.data as unknown as TimetableEntryWithNamesDto[]),

  // ── Change requests ──────────────────────────────────────────────────────
  submitChangeRequest: (data: SubmitChangeRequestInput) =>
    timetableApi.timetableSubmitChangeRequest({
      ...data,
      reason: data.reason ?? "",
    } as Parameters<typeof timetableApi.timetableSubmitChangeRequest>[0]).then((r) => r.data as unknown as TimetableChangeRequestDto),

  myChangeRequests: () => timetableApi.timetableMyChangeRequests().then((r) => r.data as unknown as TimetableChangeRequestDto[]),

  listPendingChangeRequests: () =>
    timetableApi.timetableListPendingChangeRequests().then((r) => r.data as unknown as TimetableChangeRequestDto[]),

  approveChangeRequest: (requestId: number, decisionNote?: string) =>
    timetableApi.timetableApproveChangeRequest(requestId, { decisionNote: decisionNote ?? "" })
      .then((r) => r.data as unknown as TimetableChangeRequestDto),

  rejectChangeRequest: (requestId: number, decisionNote?: string) =>
    timetableApi.timetableRejectChangeRequest(requestId, { decisionNote: decisionNote ?? "" })
      .then((r) => r.data as unknown as TimetableChangeRequestDto),

  // ── Locking ────────────────────────────────────────────────────────────
  lockEntry: (entryId: number) => timetableApi.timetableLockEntry(entryId).then((r) => r.data as unknown as TimetableEntryDto),
  unlockEntry: (entryId: number) => timetableApi.timetableUnlockEntry(entryId).then((r) => r.data as unknown as TimetableEntryDto),

  checkEntryConflicts: (entryId: number, data: ConflictCheckInput) =>
    timetableApi.timetableCheckEntryConflicts(
      entryId, data.dayOfWeek, data.startTime, data.endTime,
      data.roomId ?? undefined,
      data.instructorIds && data.instructorIds.length > 0 ? data.instructorIds.join(",") : undefined,
    ).then((r) => r.data as unknown as TimetableEntryDto[]),

  // ── Student groups ─────────────────────────────────────────────────────
  listStudentGroups: () => timetableApi.timetableListStudentGroups().then((r) => r.data as unknown as StudentGroupDto[]),

  createStudentGroup: (data: CreateStudentGroupInput) =>
    timetableApi.timetableCreateStudentGroup(data as Parameters<typeof timetableApi.timetableCreateStudentGroup>[0])
      .then((r) => r.data as unknown as StudentGroupDto),

  updateStudentGroup: (groupId: number, data: UpdateStudentGroupInput) =>
    timetableApi.timetableUpdateStudentGroup(groupId, data as Parameters<typeof timetableApi.timetableUpdateStudentGroup>[1])
      .then((r) => r.data as unknown as StudentGroupDto),

  deleteStudentGroup: (groupId: number) => timetableApi.timetableDeleteStudentGroup(groupId),

  // ── Teacher / room availability ────────────────────────────────────────
  listTeacherAvailability: (assistantId: number) =>
    timetableApi.timetableListTeacherAvailability(assistantId).then((r) => r.data as unknown as TeacherAvailabilityDto[]),

  createTeacherAvailability: (data: CreateTeacherAvailabilityInput) =>
    timetableApi.timetableCreateTeacherAvailability({
      ...data, kind: data.kind ?? "unavailable",
    } as Parameters<typeof timetableApi.timetableCreateTeacherAvailability>[0]).then((r) => r.data as unknown as TeacherAvailabilityDto),

  deleteTeacherAvailability: (assistantId: number, availabilityId: number) =>
    timetableApi.timetableDeleteTeacherAvailability(assistantId, availabilityId),

  listRoomAvailability: (roomId: number) =>
    timetableApi.timetableListRoomAvailability(roomId).then((r) => r.data as unknown as RoomAvailabilityDto[]),

  createRoomAvailability: (data: CreateRoomAvailabilityInput) =>
    timetableApi.timetableCreateRoomAvailability(data as Parameters<typeof timetableApi.timetableCreateRoomAvailability>[0])
      .then((r) => r.data as unknown as RoomAvailabilityDto),

  deleteRoomAvailability: (roomId: number, availabilityId: number) =>
    timetableApi.timetableDeleteRoomAvailability(roomId, availabilityId),
};
