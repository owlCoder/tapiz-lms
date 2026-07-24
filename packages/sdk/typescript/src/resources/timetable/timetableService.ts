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
  createdAt: string;
  updatedAt: string;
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
  instructorIds?: number[];
  expectedStudents?: number;
}

export interface GenerateVersionInput {
  studyProgramId: number;
  semester: number;
  academicYear: string;
  label?: string;
  requirements: GenerateRequirementInput[];
}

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
      requirements: data.requirements.map((req) => ({ ...req, instructorIds: req.instructorIds ?? [] })),
    } as Parameters<typeof timetableApi.timetableGenerateVersion>[0]).then((r) => r.data as unknown as TimetableVersionDto),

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
};
