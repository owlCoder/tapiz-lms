import {
  pgTable, serial, integer, varchar, text, time, timestamp, jsonb,
  index, uniqueIndex,
} from "drizzle-orm/pg-core";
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
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_timetable_entries_version_day").on(t.versionId, t.dayOfWeek),
  index("idx_timetable_entries_room_day").on(t.roomId, t.dayOfWeek),
  index("idx_timetable_entries_version_subject").on(t.versionId, t.subjectId),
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

export type TimetableVersionRow          = typeof timetableVersions.$inferSelect;
export type TimetableEntryRow            = typeof timetableEntries.$inferSelect;
export type TimetableEntryInstructorRow  = typeof timetableEntryInstructors.$inferSelect;
export type TimetableChangeRequestRow    = typeof timetableChangeRequests.$inferSelect;
export type TimetableVersionHistoryRow   = typeof timetableVersionHistory.$inferSelect;
