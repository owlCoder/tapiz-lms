import type { Result } from "../../../shared/result";
import type {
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
  /** Instructors eligible for this subject (typically from `subjectAssistants`); greedily assigned round-robin. */
  instructorIds: number[];
  /** Optional expected group size, matched against room capacity when known. */
  expectedStudents?: number;
}

export interface GenerateVersionInput {
  studyProgramId: number;
  semester: number;
  academicYear: string;
  label?: string;
  requirements: GenerateRequirement[];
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

export interface TimetablePdfRow {
  dayOfWeek: number;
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
  /** Best-effort greedy assignment across rooms (type-matched) and instructors (never double-booked). Creates a new `draft` version + its entries. */
  generateVersion(facultyId: number, userId: number, data: GenerateVersionInput): Promise<Result<TimetableVersionDto>>;
  /** `draft -> published`; auto-archives any other `published` version for the same (studyProgramId, semester, academicYear) tuple. */
  publishVersion(facultyId: number, versionId: number): Promise<Result<TimetableVersionDto>>;
  deleteVersion(facultyId: number, versionId: number): Promise<Result<boolean>>;

  // ── Entries (FM CRUD within a version) ──────────────────────────────────
  listEntries(facultyId: number, versionId: number): Promise<Result<TimetableEntryDto[]>>;
  createEntry(facultyId: number, userId: number, versionId: number, data: CreateEntryInput): Promise<Result<TimetableEntryDto>>;
  updateEntry(facultyId: number, userId: number, entryId: number, data: TimetableEntryUpdate): Promise<Result<TimetableEntryDto>>;
  deleteEntry(facultyId: number, userId: number, entryId: number): Promise<Result<boolean>>;
  listHistory(facultyId: number, versionId: number): Promise<Result<TimetableVersionHistoryDto[]>>;

  // ── Personal (assistant) view ────────────────────────────────────────────
  /**
   * Entries where `assistantId` is an instructor, from the faculty's currently-`published`
   * version for `studyProgramId`/`semester`/`academicYear`. Enriched with display names since
   * assistants can't call the FM-only subject/room lookups the FM UI uses instead.
   */
  myTimetable(facultyId: number, assistantId: number, studyProgramId: number, semester: number, academicYear: string): Promise<Result<TimetableEntryWithNamesDto[]>>;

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
}
