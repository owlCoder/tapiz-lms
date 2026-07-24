import type { Result } from "../../../shared/result";
import type {
  TimetableChangeRequestDto,
  TimetableChangeStatus,
  TimetableChangeType,
  TimetableEntryDto,
  TimetableParityWeek,
  TimetableSessionType,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
  TimetableVersionStatus,
} from "../../dto/timetable/TimetableDto";

export interface TimetableVersionInput {
  facultyId: number;
  studyProgramId: number;
  semester: number;
  academicYear: string;
  label?: string;
  createdByUserId?: number | null;
  status?: TimetableVersionStatus;
  generatedAt?: Date | null;
}

export interface TimetableEntryInput {
  versionId: number;
  subjectId: number;
  roomId?: number | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: TimetableSessionType;
  groupLabel?: string;
  parityWeek?: TimetableParityWeek;
  note?: string;
  instructorIds: number[];
}

export interface TimetableEntryUpdate {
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

export interface TimetableChangeRequestInput {
  entryId: number;
  requestedByUserId: number;
  requestedByRole: string;
  changeType: TimetableChangeType;
  proposedInstructorId?: number | null;
  proposedRoomId?: number | null;
  proposedDayOfWeek?: number | null;
  proposedStartTime?: string | null;
  proposedEndTime?: string | null;
  reason?: string;
}

/**
 * `dayOfWeek`/`startTime`/`endTime`/`roomId`/`instructorIds` describe the slot to check;
 * `parityWeek` is used to skip entries whose parity doesn't overlap (odd vs even never
 * collide). `excludeEntryId` lets an edit re-check without colliding with itself.
 */
export interface TimetableCollisionQuery {
  versionId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  parityWeek: TimetableParityWeek;
  roomId?: number | null;
  instructorIds?: number[];
  excludeEntryId?: number;
}

export interface ITimetableRepository {
  // ── Versions ─────────────────────────────────────────────────────────────
  createVersion(data: TimetableVersionInput): Promise<Result<TimetableVersionDto>>;
  findVersionById(id: number): Promise<Result<TimetableVersionDto>>;
  findVersionsByFaculty(facultyId: number): Promise<Result<TimetableVersionDto[]>>;
  findPublishedVersion(facultyId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableVersionDto | null>>;
  /** Transitions `draft -> published`, atomically archiving any currently-`published` version for the same tuple, inside one transaction. */
  publishVersion(id: number): Promise<Result<TimetableVersionDto>>;
  archiveVersion(id: number): Promise<Result<TimetableVersionDto>>;
  deleteVersion(id: number, facultyId: number): Promise<Result<boolean>>;

  // ── Entries ──────────────────────────────────────────────────────────────
  createEntry(data: TimetableEntryInput): Promise<Result<TimetableEntryDto>>;
  findEntryById(id: number): Promise<Result<TimetableEntryDto>>;
  findEntriesByVersion(versionId: number): Promise<Result<TimetableEntryDto[]>>;
  findEntriesForInstructor(assistantId: number, versionId: number): Promise<Result<TimetableEntryDto[]>>;
  updateEntry(id: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>>;
  deleteEntry(id: number): Promise<Result<boolean>>;
  /** Real collision check: same dayOfWeek + (same roomId OR shared instructor) + overlapping [startTime,endTime), parity-compatible. */
  findCollidingEntries(query: TimetableCollisionQuery): Promise<Result<TimetableEntryDto[]>>;

  // ── Change requests ──────────────────────────────────────────────────────
  createChangeRequest(data: TimetableChangeRequestInput): Promise<Result<TimetableChangeRequestDto>>;
  findChangeRequestById(id: number): Promise<Result<TimetableChangeRequestDto>>;
  findPendingChangeRequestsForFaculty(facultyId: number): Promise<Result<TimetableChangeRequestDto[]>>;
  findChangeRequestsForUser(userId: number): Promise<Result<TimetableChangeRequestDto[]>>;
  decideChangeRequest(id: number, status: TimetableChangeStatus, decidedByUserId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>>;

  // ── History ──────────────────────────────────────────────────────────────
  appendHistory(versionId: number, changedByUserId: number | null, changeSummary: string, snapshot: TimetableEntryDto[]): Promise<Result<TimetableVersionHistoryDto>>;
  findHistoryForVersion(versionId: number): Promise<Result<TimetableVersionHistoryDto[]>>;
}
