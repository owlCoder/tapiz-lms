import {
  pgTable, serial, integer, varchar, text, time, timestamp, jsonb, boolean,
  index, uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { faculties, studyPrograms } from "./institution.schema";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";
import { rooms } from "./resourceBooking.schema";

/**
 * One row = one weekly schedule "version" for a (facultyId, studyProgramId, semester,
 * academicYear) tuple. Separate from `sessions` (subject.schema.ts) — sessions are concrete
 * per-occurrence attendance/QR-check-in events, this is a recurring weekly template. Only one
 * `published` version may exist per tuple at a time — enforced at the service level (see
 * `TimetableService.publishVersion`'s auto-archive-previous step), not a DB constraint, since a
 * transient two-published-rows state legitimately exists mid-publish-transaction.
 */
export const timetableVersions = pgTable("timetable_versions", {
  id:             serial("id").primaryKey(),
  facultyId:      integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  studyProgramId: integer("study_program_id").notNull().references(() => studyPrograms.id, { onDelete: "cascade" }),
  semester:       integer("semester").notNull(),
  academicYear:   varchar("academic_year", { length: 9 }).notNull(),
  // draft | published | archived
  status:         varchar("status", { length: 20 }).notNull().default("draft"),
  label:          varchar("label", { length: 200 }).notNull().default(""),
  generatedAt:    timestamp("generated_at", { withTimezone: true }),
  publishedAt:    timestamp("published_at", { withTimezone: true }),
  createdByUserId: integer("created_by_user_id"),
  createdAt:      timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_timetable_versions_lookup").on(t.facultyId, t.studyProgramId, t.semester, t.academicYear, t.status),
]);

/**
 * One weekly recurring class slot within a version. `startTime`/`endTime` are Postgres `time`
 * (not `timestamp`) — they repeat every week, not tied to a specific calendar date, unlike
 * `resource_bookings.start_time`/`end_time`.
 */
export const timetableEntries = pgTable("timetable_entries", {
  id:           serial("id").primaryKey(),
  versionId:    integer("version_id").notNull().references(() => timetableVersions.id, { onDelete: "cascade" }),
  subjectId:    integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  // Nullable until the FM assigns a room (e.g. right after a best-effort generate pass).
  roomId:       integer("room_id").references(() => rooms.id, { onDelete: "set null" }),
  dayOfWeek:    integer("day_of_week").notNull(), // 1 (Monday) - 7 (Sunday)
  startTime:    time("start_time").notNull(),
  endTime:      time("end_time").notNull(),
  // lecture | exercise_computer | exercise_auditory | other
  sessionType:  varchar("session_type", { length: 30 }).notNull().default("lecture"),
  // Free-text group notation (covers "1(1-16)", "1(2)", "Opredeljeni" from the source PDF
  // without a dedicated group-notation parser).
  groupLabel:   varchar("group_label", { length: 100 }).notNull().default(""),
  // all | odd | even — "svake druge nedelje" biweekly rotation. Two entries in the identical
  // (dayOfWeek, room/instructor, time) slot with opposite odd/even parity are NOT a collision.
  parityWeek:   varchar("parity_week", { length: 10 }).notNull().default("all"),
  note:         text("note").notNull().default(""),
  // MILP locking: a locked entry's candidate is fixed during regeneration — the solver never
  // moves it. `lockedByUserId`/`lockedAt` are audit metadata, not enforced by the DB.
  isLocked:       boolean("is_locked").notNull().default(false),
  lockedByUserId: integer("locked_by_user_id"),
  lockedAt:       timestamp("locked_at", { withTimezone: true }),
  // The solver occurrence this entry was generated from. Empty for hand-created entries.
  //
  // Regeneration re-imposes locks by matching this key, NOT by re-deriving one from
  // `subjectId`/`sessionType`/`groupLabel`: `groupLabel` is free text an FM may edit at any time
  // (and carries un-parseable notations like "Opredeljeni" or "1(1-16)"), so a derived key silently
  // binds a lock to the wrong group — or to group 1 — after any relabel.
  occurrenceKey:  varchar("occurrence_key", { length: 120 }).notNull().default(""),
  // Nullable — coexists with the free-text `groupLabel` above as a fallback for entries not yet
  // migrated to a structured `studentGroups` row.
  studentGroupId: integer("student_group_id").references((): AnyPgColumn => studentGroups.id, { onDelete: "set null" }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_timetable_entries_version_day").on(t.versionId, t.dayOfWeek),
  index("idx_timetable_entries_room_day").on(t.roomId, t.dayOfWeek),
  index("idx_timetable_entries_version_subject").on(t.versionId, t.subjectId),
  index("idx_timetable_entries_student_group").on(t.studentGroupId),
  index("idx_timetable_entries_locked").on(t.versionId, t.isLocked),
]);

/** Join table: an entry can have 2+ instructors (per the source PDF's multi-instructor rows). */
export const timetableEntryInstructors = pgTable("timetable_entry_instructors", {
  id:           serial("id").primaryKey(),
  entryId:      integer("entry_id").notNull().references(() => timetableEntries.id, { onDelete: "cascade" }),
  assistantId:  integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
}, (t) => [
  uniqueIndex("uq_timetable_entry_instructor").on(t.entryId, t.assistantId),
  index("idx_timetable_entry_instructors_assistant_entry").on(t.assistantId, t.entryId),
]);

/** Assistant/instructor-initiated change request against a `published` version's entry. */
export const timetableChangeRequests = pgTable("timetable_change_requests", {
  id:                   serial("id").primaryKey(),
  entryId:              integer("entry_id").notNull().references(() => timetableEntries.id, { onDelete: "cascade" }),
  requestedByUserId:    integer("requested_by_user_id").notNull(),
  requestedByRole:      varchar("requested_by_role", { length: 20 }).notNull().default("assistant"),
  // swap_instructor | change_room | change_time | cancel_entry | other
  changeType:           varchar("change_type", { length: 30 }).notNull(),
  proposedInstructorId: integer("proposed_instructor_id").references(() => assistants.id, { onDelete: "set null" }),
  proposedRoomId:       integer("proposed_room_id").references(() => rooms.id, { onDelete: "set null" }),
  proposedDayOfWeek:    integer("proposed_day_of_week"),
  proposedStartTime:    time("proposed_start_time"),
  proposedEndTime:      time("proposed_end_time"),
  reason:               text("reason").notNull().default(""),
  // pending | approved | rejected
  status:               varchar("status", { length: 20 }).notNull().default("pending"),
  decidedByUserId:      integer("decided_by_user_id"),
  decidedAt:            timestamp("decided_at", { withTimezone: true }),
  decisionNote:         text("decision_note").notNull().default(""),
  createdAt:            timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_timetable_change_requests_entry_status").on(t.entryId, t.status),
  index("idx_timetable_change_requests_requester").on(t.requestedByUserId),
]);

/**
 * Audit trail row per meaningful change to a version — written on every entry edit AFTER a
 * version has been published (pre-publish draft edits aren't historically interesting yet, per
 * the design plan). `snapshotJson` is a full copy of the version's entries at that point, for
 * rollback/diff display.
 */
export const timetableVersionHistory = pgTable("timetable_version_history", {
  id:             serial("id").primaryKey(),
  versionId:      integer("version_id").notNull().references(() => timetableVersions.id, { onDelete: "cascade" }),
  changedByUserId: integer("changed_by_user_id"),
  changeSummary:  text("change_summary").notNull().default(""),
  snapshotJson:   jsonb("snapshot_json").notNull().default([]),
  createdAt:      timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_timetable_version_history_version").on(t.versionId, t.createdAt),
]);

/**
 * Structured student-group hierarchy for MILP scheduling. A session assigned to a parent group
 * blocks all descendant groups at that slot (and vice versa) — enforced in the solver's
 * candidate/constraint generation, not a DB constraint (mirrors how "one published version" is
 * enforced at the service level, not here).
 */
export const studentGroups = pgTable("student_groups", {
  id:             serial("id").primaryKey(),
  facultyId:      integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  studyProgramId: integer("study_program_id").notNull().references(() => studyPrograms.id, { onDelete: "cascade" }),
  name:           varchar("name", { length: 100 }).notNull(),
  parentGroupId:  integer("parent_group_id").references((): AnyPgColumn => studentGroups.id, { onDelete: "set null" }),
  studentCount:   integer("student_count"),
  createdAt:      timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_student_groups_faculty_program").on(t.facultyId, t.studyProgramId),
  index("idx_student_groups_parent").on(t.parentGroupId),
]);

/** Per-teacher weekly availability window the solver prunes candidates against pre-solve. */
export const teacherAvailability = pgTable("teacher_availability", {
  id:           serial("id").primaryKey(),
  assistantId:  integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  dayOfWeek:    integer("day_of_week").notNull(), // 1 (Monday) - 7 (Sunday)
  startTime:    time("start_time").notNull(),
  endTime:      time("end_time").notNull(),
  // unavailable | preferred | avoid
  kind:         varchar("kind", { length: 20 }).notNull().default("unavailable"),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_teacher_availability_assistant_day").on(t.assistantId, t.dayOfWeek),
]);

/** Per-room weekly unavailability window (rooms have no "preferred" concept, unlike teachers). */
export const roomAvailability = pgTable("room_availability", {
  id:         serial("id").primaryKey(),
  roomId:     integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  dayOfWeek:  integer("day_of_week").notNull(), // 1 (Monday) - 7 (Sunday)
  startTime:  time("start_time").notNull(),
  endTime:    time("end_time").notNull(),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_room_availability_room_day").on(t.roomId, t.dayOfWeek),
]);

export type TimetableVersionRow          = typeof timetableVersions.$inferSelect;
export type TimetableEntryRow            = typeof timetableEntries.$inferSelect;
export type TimetableEntryInstructorRow  = typeof timetableEntryInstructors.$inferSelect;
export type TimetableChangeRequestRow    = typeof timetableChangeRequests.$inferSelect;
export type TimetableVersionHistoryRow   = typeof timetableVersionHistory.$inferSelect;
export type StudentGroupRow              = typeof studentGroups.$inferSelect;
export type TeacherAvailabilityRow       = typeof teacherAvailability.$inferSelect;
export type RoomAvailabilityRow          = typeof roomAvailability.$inferSelect;
