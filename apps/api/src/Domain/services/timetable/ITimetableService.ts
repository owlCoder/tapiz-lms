import type { Result } from "../../../shared/result";
import type {
  RoomAvailabilityDto,
  StudentGroupDto,
  TeacherAvailabilityDto,
  TeacherAvailabilityKind,
  TimetableChangeRequestDto,
  TimetableChangeType,
  TimetableEntryDto,
  TimetableEntryWithNamesDto,
  TimetableParityWeek,
  TimetableSessionType,
  TimetableVersionDto,
  TimetableVersionHistoryDto,
} from "../../dto/timetable/TimetableDto";
import type { TimetableEntryUpdate } from "../../repositories/timetable/ITimetableRepository";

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
  instructorIds: number[];
}

/** One (subject, sessionType, group-count) requirement row the FM fills in before generating a draft. */
export interface GenerateRequirement {
  subjectId: number;
  sessionType: TimetableSessionType;
  groupCount: number;
  /**
   * School hours ("časova") this session occupies in one weekly block, from the subject's fond
   * (e.g. 2 for a 2-hour lecture). Drives the block's real duration — see `schoolHoursToMinutes`
   * in `candidateGeneration.ts`. Defaults to 2 when the caller declares a requirement manually
   * without stating a fond.
   */
  schoolHours?: number;
  /** Instructors eligible for this subject (typically from `subjectAssistants`); assigned round-robin across groups. */
  instructorIds: number[];
  /** Optional expected group size, matched against room capacity when known. */
  expectedStudents?: number;
  /** Structured student group this requirement's occurrences belong to, if the FM has set one up (drives hierarchy-aware MILP conflict constraints). */
  studentGroupId?: number;
  /**
   * Additional groups seated in the SAME session as `studentGroupId` — several small groups sharing
   * one room for auditorne vežbe (FTN prints these as "7,8,9"). All of them are blocked for the
   * slot, and all appear in the printed group label.
   */
  coSeatedGroupIds?: number[];
  /**
   * Subset of `instructorIds` physically present. A merged session formally records one instructor
   * per merged group (required for ministry reporting) while a single person runs the room, so the
   * rest must stay schedulable elsewhere. Omitted means everyone listed is teaching.
   */
  teachingInstructorIds?: number[];
  /**
   * Rooms this subject/department normally teaches in. This is a soft affinity: compatible
   * faculty rooms outside the list remain eligible as overflow capacity.
   */
  preferredRoomIds?: number[];
}

/**
 * A subject filled in via its weekly fond ("fond časova", e.g. 2+2+0) instead of manually
 * declaring each session-type requirement — the service expands this into `GenerateRequirement`s
 * using the subject's `weeklyHours` and the given `studentCount` (auto-computing exercise group
 * count per Pravilnik Član 4.8/4.11/4.12; see `solver/workloadExpansion.ts`).
 */
export interface GenerateWorkloadInput {
  subjectId: number;
  studentCount: number;
  instructorIds: number[];
  /** The cohort that attends lectures together ("SVI") — typically a year/semester parent group. */
  studentGroupId?: number;
  /**
   * Child groups the cohort splits into for exercises. Each exercise occurrence is bound to one of
   * these, so a student's week is "all lectures + their own exercises". Omit to bind exercises to
   * `studentGroupId` as well (which charges every parallel group to the same cohort).
   */
  exerciseGroupIds?: number[];
  /**
   * Per-session-type group size for this program, clamped to the Pravilnik ceiling. PR/PSI runs
   * ~16-18 per exercise group; other programs run ~10. Omit to use the legal maximum.
   */
  groupSizes?: Partial<Record<TimetableSessionType, number>>;
  /**
   * Child groups seated together in one auditorne session ("3,4" or "7,8,9" in the published
   * schedules). Omit to derive it from group size against the 32-student cap.
   */
  auditoryGroupsPerSession?: number;
  /** Optional subject/department room affinity propagated to every expanded occurrence. */
  preferredRoomIds?: number[];
}

export interface GenerateVersionInput {
  studyProgramId: number;
  semester: number;
  academicYear: string;
  label?: string;
  /** Program-level primary rooms. Per-requirement preferences override this list. */
  preferredRoomIds?: number[];
  /** Manually-declared requirements (today's path) — merged with any expanded from `workloads` below. */
  requirements: GenerateRequirement[];
  /** Fond-časova-driven subjects — expanded into `requirements` server-side before generation. */
  workloads?: GenerateWorkloadInput[];
  /** Overrides the default (`shared/config.ts`'s TIMETABLE_SOLVER_TIME_LIMIT_MS) solver time budget for this call only. */
  solverTimeLimitMs?: number;
  /** Include Saturday in the candidate slot grid (default false — most schedules avoid it). */
  includeSaturday?: boolean;
  /**
   * Regenerate while honoring the locks already placed in an existing version of this faculty:
   * every `isLocked` entry there is re-imposed as a fixed placement, so the FM's pinned slots
   * survive a re-solve. Omit to generate from scratch (no locks carried over).
   */
  basedOnVersionId?: number;
}

/** One independently published program/semester draft participating in a faculty-wide solve. */
export interface FacultySchedulePlan {
  studyProgramId: number;
  semester: number;
  label?: string;
  /** Program/department primary rooms; compatible faculty rooms remain available as overflow. */
  preferredRoomIds?: number[];
  requirements: GenerateRequirement[];
  workloads?: GenerateWorkloadInput[];
}

export interface GenerateFacultyScheduleInput {
  academicYear: string;
  plans: FacultySchedulePlan[];
  solverTimeLimitMs?: number;
  includeSaturday?: boolean;
}

/** All plans are solved together and either all resulting draft versions persist, or none do. */
export type GenerateFacultyScheduleResult =
  | {
      status: "generated";
      versions: TimetableVersionDto[];
      unscheduled: {
        planIndex: number;
        occurrenceKey: string;
        subjectId: number;
        sessionType: TimetableSessionType;
        groupLabel: string;
      }[];
    }
  | { status: "infeasible"; diagnostics: { code: string; message: string; entityIds: string[]; suggestions: string[] }[] };

/** `generateVersion`'s result: either a persisted draft version, or an infeasible report with no version created. */
export type GenerateVersionResult =
  | {
      status: "generated";
      version: TimetableVersionDto;
      /**
       * Locks from `basedOnVersionId` that could not be re-imposed (their occurrence no longer
       * exists, or they predate occurrence keys). Non-zero means the new draft is missing pins the
       * FM had set, so the UI must say so rather than report a clean success.
       */
      unappliedLockCount: number;
      /**
       * Sessions the solver could not fit and deliberately left out. The draft is still created and
       * every placed entry satisfies all hard constraints — this is a *partial* schedule, and a
       * non-empty list means the FM must resolve the shortfall (add rooms, relax the fond, allow
       * Saturday) rather than assume the draft is complete.
       */
      unscheduled: {
        occurrenceKey: string;
        subjectId: number;
        sessionType: TimetableSessionType;
        groupLabel: string;
      }[];
    }
  | { status: "infeasible"; diagnostics: { code: string; message: string; entityIds: string[]; suggestions: string[] }[] };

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

/**
 * Sentinel `groupLabel` meaning "the whole cohort attends" — the PDF service renders it in the
 * requested locale (FTN's own schedules print "СВИ"). Kept as a marker rather than a translated
 * word so the API stays language-neutral; must match the PDF service's `ALL_GROUPS_MARKER`.
 */
export const ALL_GROUPS_MARKER = "*";

/** One session as it appears in a room's weekly occupancy listing. */
export interface RoomOccupancySession {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  groupLabel: string;
  sessionType: TimetableSessionType;
  subjectName: string;
  /** School hours this block occupies, recovered from its wall-clock length. */
  schoolHours: number;
}

/** A room and everything booked into it for the week, including rooms with nothing scheduled. */
export interface RoomOccupancyRoom {
  roomId: number;
  name: string;
  roomType: string;
  capacity: number | null;
  sessions: RoomOccupancySession[];
}

export interface RoomOccupancyReport {
  version: TimetableVersionDto;
  studyProgramLabel: string;
  /** School hours a room can host per week — the utilization denominator. */
  weeklyCapacityHours: number;
  rooms: RoomOccupancyRoom[];
}

export interface TimetablePdfRow {
  dayOfWeek: number;
  /** Bare group number(s) as printed ("3" / "3,4"), or `ALL_GROUPS_MARKER` for a whole-cohort session. */
  groupLabel: string;
  startTime: string;
  endTime: string;
  roomName: string;
  sessionType: TimetableSessionType;
  subjectName: string;
  instructorNames: string;
}

export interface ITimetableService {
  // ── Versions ─────────────────────────────────────────────────────────────
  listVersions(facultyId: number): Promise<Result<TimetableVersionDto[]>>;
  getVersion(facultyId: number, versionId: number): Promise<Result<TimetableVersionDto>>;
  /**
   * MILP-optimized assignment across rooms (type/capacity-matched), instructors, and structured
   * student groups (hierarchy-aware), respecting teacher/room availability windows. When
   * `data.basedOnVersionId` is set, every locked entry in that version is re-imposed as a fixed
   * placement; without it, generation starts from scratch and no locks are carried over. On a
   * feasible/optimal/timelimit solve, persists a new `draft` version + its entries in one
   * transaction. On infeasible, returns diagnostics and creates nothing.
   */
  generateVersion(facultyId: number, userId: number, data: GenerateVersionInput): Promise<Result<GenerateVersionResult>>;
  /** Solves multiple program/semester plans in one model so shared rooms and staff cannot collide. */
  generateFacultySchedule(facultyId: number, userId: number, data: GenerateFacultyScheduleInput): Promise<Result<GenerateFacultyScheduleResult>>;
  /** `draft -> published`; auto-archives any other `published` version for the same (studyProgramId, semester, academicYear) tuple. */
  publishVersion(facultyId: number, versionId: number): Promise<Result<TimetableVersionDto>>;
  deleteVersion(facultyId: number, versionId: number): Promise<Result<boolean>>;

  // ── Entries (FM CRUD within a version) ──────────────────────────────────
  listEntries(facultyId: number, versionId: number): Promise<Result<TimetableEntryDto[]>>;
  createEntry(facultyId: number, userId: number, versionId: number, data: CreateEntryInput): Promise<Result<TimetableEntryDto>>;
  updateEntry(facultyId: number, userId: number, entryId: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>>;
  deleteEntry(facultyId: number, userId: number, entryId: number): Promise<Result<boolean>>;
  listHistory(facultyId: number, versionId: number): Promise<Result<TimetableVersionHistoryDto[]>>;
  /** Locks/unlocks an entry — a locked entry's slot/room is fixed and never moved by a future `generateVersion` call. */
  setEntryLock(facultyId: number, userId: number, entryId: number, locked: boolean): Promise<Result<TimetableEntryDto>>;
  /** Pre-save conflict check for the manual-edit UI — same rule as `updateEntry`'s collision check, exposed read-only. */
  checkEntryConflicts(facultyId: number, entryId: number, data: { dayOfWeek: number; startTime: string; endTime: string; roomId?: number | null; instructorIds?: number[] }): Promise<Result<TimetableEntryDto[]>>;

  // ── Personal (assistant) view ────────────────────────────────────────────
  /**
   * Entries where `assistantId` is an instructor, from the faculty's currently-`published`
   * version for `studyProgramId`/`semester`/`academicYear`. Enriched with display names since
   * assistants can't call the FM-only subject/room lookups the FM UI uses instead.
   */
  myTimetable(facultyId: number, assistantId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>>;
  /** All of an instructor's entries across every published version in the faculty for one academic year, regardless of study program/semester. */
  myTimetableForYear(facultyId: number, assistantId: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>>;

  // ── Change requests ──────────────────────────────────────────────────────
  submitChangeRequest(userId: number, facultyId: number, data: SubmitChangeRequestInput): Promise<Result<TimetableChangeRequestDto>>;
  listPendingChangeRequests(facultyId: number): Promise<Result<TimetableChangeRequestDto[]>>;
  listMyChangeRequests(userId: number): Promise<Result<TimetableChangeRequestDto[]>>;
  /** Applies the proposed change to the entry after re-running the collision check, writes a history row, and emails the requester. */
  approveChangeRequest(facultyId: number, userId: number, requestId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>>;
  rejectChangeRequest(facultyId: number, userId: number, requestId: number, decisionNote?: string): Promise<Result<TimetableChangeRequestDto>>;

  // ── PDF export ───────────────────────────────────────────────────────────
  /** Resolves version entries into printable rows (room/subject/instructor names joined in). */
  buildPdfRows(facultyId: number, versionId: number): Promise<Result<{ version: TimetableVersionDto; studyProgramLabel: string; rows: TimetablePdfRow[] }>>;
  /**
   * Weekly per-room occupancy for one version: every active room in the faculty with the sessions
   * booked into it, so an FM can see which rooms are saturated and which have slots left. Rooms
   * with nothing scheduled are included (that absence is the useful signal).
   */
  buildRoomOccupancy(facultyId: number, versionId: number): Promise<Result<RoomOccupancyReport>>;

  // ── Student groups ────────────────────────────────────────────────────────
  listStudentGroups(facultyId: number): Promise<Result<StudentGroupDto[]>>;
  createStudentGroup(facultyId: number, data: CreateStudentGroupInput): Promise<Result<StudentGroupDto>>;
  updateStudentGroup(facultyId: number, groupId: number, data: UpdateStudentGroupInput): Promise<Result<StudentGroupDto>>;
  deleteStudentGroup(facultyId: number, groupId: number): Promise<Result<boolean>>;

  // ── Teacher / room availability ───────────────────────────────────────────
  listTeacherAvailability(facultyId: number, assistantId: number): Promise<Result<TeacherAvailabilityDto[]>>;
  createTeacherAvailability(facultyId: number, data: CreateTeacherAvailabilityInput): Promise<Result<TeacherAvailabilityDto>>;
  deleteTeacherAvailability(facultyId: number, assistantId: number, availabilityId: number): Promise<Result<boolean>>;
  listRoomAvailability(facultyId: number, roomId: number): Promise<Result<RoomAvailabilityDto[]>>;
  createRoomAvailability(facultyId: number, data: CreateRoomAvailabilityInput): Promise<Result<RoomAvailabilityDto>>;
  deleteRoomAvailability(facultyId: number, roomId: number, availabilityId: number): Promise<Result<boolean>>;
}
