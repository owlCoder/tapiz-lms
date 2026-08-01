import type { Result } from "../../../shared/result";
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
  studentGroupId?: number | null;
  /** Defaults to false. Set when regeneration carries a lock over from a previous version. */
  isLocked?: boolean;
  /** Preserved across a regenerate so the pin keeps its original author/timestamp. */
  lockedByUserId?: number | null;
  lockedAt?: Date | null;
  /** Solver occurrence key; empty for hand-created entries. */
  occurrenceKey?: string;
}

export interface TimetableVersionBatchInput {
  version: TimetableVersionInput;
  entries: Omit<TimetableEntryInput, "versionId">[];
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
  studentGroupId?: number | null;
}

export interface StudentGroupInput {
  facultyId: number;
  studyProgramId: number;
  name: string;
  parentGroupId?: number | null;
  studentCount?: number | null;
}

export interface StudentGroupUpdate {
  name?: string;
  parentGroupId?: number | null;
  studentCount?: number | null;
}

export interface TeacherAvailabilityInput {
  assistantId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  kind?: TeacherAvailabilityKind;
}

export interface RoomAvailabilityInput {
  roomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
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
  /** Bulk-inserts generated entries in one transaction — see the implementation for why generation cannot use per-entry `createEntry`. Resolves to the number of rows written. */
  createEntriesBulk(entries: TimetableEntryInput[]): Promise<Result<number>>;
  /** Atomically creates every version and its generated entries for one faculty-wide solve. */
  createVersionBatch(items: TimetableVersionBatchInput[]): Promise<Result<TimetableVersionDto[]>>;
  findEntryById(id: number): Promise<Result<TimetableEntryDto>>;
  findEntriesByVersion(versionId: number): Promise<Result<TimetableEntryDto[]>>;
  findEntriesForInstructor(assistantId: number, versionId: number): Promise<Result<TimetableEntryDto[]>>;
  /** All of an instructor's entries across every published version in this faculty for one academic year, regardless of study program/semester. */
  findEntriesForInstructorInFacultyYear(assistantId: number, facultyId: number, academicYear: string): Promise<Result<TimetableEntryDto[]>>;
  updateEntry(id: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>>;
  deleteEntry(id: number): Promise<Result<boolean>>;
  /** Real collision check: same dayOfWeek + (same roomId OR shared instructor) + overlapping [startTime,endTime), parity-compatible. */
  findCollidingEntries(query: TimetableCollisionQuery): Promise<Result<TimetableEntryDto[]>>;
  /** Sets/clears `isLocked`+`lockedByUserId`+`lockedAt` — the MILP solver fixes a locked entry's candidate during regeneration. */
  setEntryLock(id: number, locked: boolean, userId: number | null): Promise<Result<TimetableEntryDto>>;

  // ── Student groups (hierarchy for MILP group-conflict constraints) ───────
  createStudentGroup(data: StudentGroupInput): Promise<Result<StudentGroupDto>>;
  findStudentGroupById(id: number): Promise<Result<StudentGroupDto>>;
  findStudentGroupsByFaculty(facultyId: number): Promise<Result<StudentGroupDto[]>>;
  updateStudentGroup(id: number, data: StudentGroupUpdate): Promise<Result<StudentGroupDto>>;
  deleteStudentGroup(id: number, facultyId: number): Promise<Result<boolean>>;
  /** Ancestors + descendants of a group, inclusive — the mutual-exclusivity set for slot conflicts. */
  findGroupHierarchyIds(groupId: number, facultyId: number): Promise<Result<number[]>>;
  /** Full hierarchy (ancestors + descendants) and the ancestors-only chain, in one lookup. */
  findGroupRelations(groupId: number, facultyId: number): Promise<Result<{ hierarchyIds: number[]; ancestorIds: number[] }>>;
  /** Batched `findGroupRelations`: one read of the faculty's groups for every requested id. Ids outside the faculty are omitted. */
  findGroupRelationsMany(groupIds: number[], facultyId: number): Promise<Result<Map<number, { hierarchyIds: number[]; ancestorIds: number[] }>>>;

  // ── Teacher / room availability (MILP candidate pruning) ─────────────────
  createTeacherAvailability(data: TeacherAvailabilityInput): Promise<Result<TeacherAvailabilityDto>>;
  findTeacherAvailability(assistantId: number): Promise<Result<TeacherAvailabilityDto[]>>;
  /** Batch variant for solver candidate generation — avoids one query per instructor in a requirement set. */
  findTeacherAvailabilityForAssistants(assistantIds: number[]): Promise<Result<TeacherAvailabilityDto[]>>;
  deleteTeacherAvailability(id: number, assistantId: number): Promise<Result<boolean>>;
  createRoomAvailability(data: RoomAvailabilityInput): Promise<Result<RoomAvailabilityDto>>;
  findRoomAvailability(roomId: number): Promise<Result<RoomAvailabilityDto[]>>;
  /** Batch variant for solver candidate generation — avoids one query per candidate room. */
  findRoomAvailabilityForRooms(roomIds: number[]): Promise<Result<RoomAvailabilityDto[]>>;
  deleteRoomAvailability(id: number, roomId: number): Promise<Result<boolean>>;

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
