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
  generatedAt: Date | null;
  publishedAt: Date | null;
  createdByUserId: number | null;
  createdAt: Date;
}

export interface TimetableEntryDto {
  id: number;
  versionId: number;
  subjectId: number;
  roomId: number | null;
  dayOfWeek: number;
  /** `HH:MM` or `HH:MM:SS` (Postgres `time` wire format). */
  startTime: string;
  endTime: string;
  sessionType: TimetableSessionType;
  groupLabel: string;
  parityWeek: TimetableParityWeek;
  note: string;
  instructorIds: number[];
  /** MILP locking — a locked entry's slot/room is fixed during regeneration. */
  isLocked: boolean;
  lockedByUserId: number | null;
  lockedAt: Date | null;
  /**
   * Solver occurrence this entry was generated from; empty for hand-created entries.
   * Regeneration matches locks on this rather than re-deriving a key from the editable `groupLabel`.
   */
  occurrenceKey: string;
  /** Nullable — coexists with the free-text `groupLabel` fallback above. */
  studentGroupId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentGroupDto {
  id: number;
  facultyId: number;
  studyProgramId: number;
  name: string;
  parentGroupId: number | null;
  studentCount: number | null;
  createdAt: Date;
}

export type TeacherAvailabilityKind = "unavailable" | "preferred" | "avoid";

export interface TeacherAvailabilityDto {
  id: number;
  assistantId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  kind: TeacherAvailabilityKind;
  createdAt: Date;
}

export interface RoomAvailabilityDto {
  id: number;
  roomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  createdAt: Date;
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
  decidedAt: Date | null;
  decisionNote: string;
  createdAt: Date;
}

/** `TimetableEntryDto` enriched with display names, for the assistant's read-only personal view (they can't call FM-only subject/room lookups). */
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
  createdAt: Date;
}
