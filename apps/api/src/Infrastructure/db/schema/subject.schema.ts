import {
  pgTable, serial, varchar, integer, boolean, timestamp, jsonb,
  index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { assistants, students } from "./auth.schema";
import { departments, studyPrograms } from "./institution.schema";

export const subjects = pgTable("subjects", {
  id:                   serial("id").primaryKey(),
  name:                 varchar("name", { length: 200 }).notNull(),
  code:                 varchar("code", { length: 20 }).notNull(),
  academicYear:         varchar("academic_year", { length: 9 }).notNull().default(""),
  sortOrder:            integer("sort_order").notNull().default(0),
  absenceThreshold:     integer("absenceThreshold").notNull().default(5),
  sessionTypeLimits:    jsonb("sessionTypeLimits").notNull().default({}),
  minAttendancePct:     integer("minAttendancePct"),
  // Per-subject rotating-QR cadence, in seconds. Nullable on purpose: NULL means "use the
  // global QR_ROTATE_INTERVAL_SEC default", which is exactly what every existing subject did
  // before this column existed, so no subject changes cadence on deploy. Only a subject that
  // explicitly opts into a faster/slower roll stores a number here.
  // Bounds are enforced in Zod (see presentation/schemas/subject/subjectSchemas.ts), not by a CHECK,
  // matching how absenceThreshold/minAttendancePct are handled on this table.
  qrRotateIntervalSec:  integer("qr_rotate_interval_sec"),
  isActive:             boolean("isActive").notNull().default(true),
  allowSelfEnrollment:  boolean("allowSelfEnrollment").notNull().default(false),
  enrollCode:           varchar("enrollCode", { length: 12 }),
  smer:                 varchar("smer", { length: 10 }).notNull().default("PR"),
  createdAt:            timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  assistant_id:         integer("assistant_id").notNull().references(() => assistants.id),
  // Optional department (katedra-parent) link for cross-department analytics comparison.
  // Nullable — most subjects predate departments; NULL rolls up as "Unassigned" in reports.
  departmentId:         integer("department_id").references(() => departments.id, { onDelete: "set null" }),
  // Optional study-program link — drives "auto-include all subjects of this program" in the
  // timetable generate-version form. Nullable: subjects predating this field, or ones shared
  // across programs (e.g. a common first-year math course), simply won't auto-populate and stay
  // reachable only via the form's manual add. Distinct from the free-text `smer` field below,
  // which is not a validated FK and predates study_programs as a real table.
  studyProgramId:       integer("study_program_id").references(() => studyPrograms.id, { onDelete: "set null" }),
  // Weekly teaching-load fond ("fond časova", e.g. 2+2+0 hours/week), keyed by TimetableSessionType.
  // Drives MILP activity auto-generation instead of the FM manually declaring each occurrence.
  weeklyHours:          jsonb("weekly_hours").notNull().default({}),
}, (t) => [
  index("idx_subjects_assistant_active").on(t.assistant_id, t.isActive),
  index("idx_subjects_sort_order").on(t.assistant_id, t.sortOrder),
  uniqueIndex("uq_subjects_enroll_code").on(t.enrollCode),
  // Subject identity. The code repeats every academic year (a new row per year is correct) and one
  // subject may run on several smer values, so all three are needed. `name` is excluded on purpose:
  // it is free text, and including it let "ODP" and "Osnove distribuiranog programiranja" coexist
  // for the same code+year, which is what produced the duplicate this index now prevents.
  uniqueIndex("uq_subjects_code_year_smer").on(t.code, t.academicYear, t.smer),
]);

export const sessions = pgTable("sessions", {
  id:            serial("id").primaryKey(),
  sessionNumber: integer("sessionNumber").notNull(),
  qrToken:       varchar("qrToken", { length: 255 }).notNull().unique(),
  qrExpiresAt:   timestamp("qrExpiresAt", { withTimezone: true }).notNull(),
  isActive:      boolean("isActive").notNull().default(true),
  sessionType:   varchar("sessionType", { length: 50 }).notNull().default("Računarske vežbe"),
  createdAt:     timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  /**
   * When this session's QR was last opened — the "when class actually happened" signal.
   *
   * Distinct from `createdAt` because `uq_sessions_subject_assistant_number_type` keys a session on
   * (subject, assistant, number, type) with NO date, so re-opening the same numbered session on a
   * later day REUSES this row and `createdAt` keeps pointing at the first open. Bucketing the
   * attendance heatmap (#14) on `createdAt` therefore filed a re-opened session under the wrong
   * weekday/hour. Nullable so existing rows keep their meaning: readers `COALESCE` to `createdAt`,
   * which for a never-re-opened session is the same instant.
   */
  lastOpenedAt:  timestamp("lastOpenedAt", { withTimezone: true }),
  subject_id:    integer("subject_id").notNull().references(() => subjects.id),
  assistant_id:  integer("assistant_id").notNull().references(() => assistants.id),
}, (t) => [
  index("idx_sessions_qr_token").on(t.qrToken),
  index("idx_sessions_subject_number").on(t.subject_id, t.sessionNumber),
  index("idx_sessions_subject_assistant_number").on(t.subject_id, t.assistant_id, t.sessionNumber),
  index("idx_sessions_subject_type_assistant").on(t.subject_id, t.sessionType, t.assistant_id),
  index("idx_sessions_active_expires").on(t.subject_id, t.isActive, t.qrExpiresAt),
  index("idx_sessions_subject_created_at").on(t.subject_id, t.createdAt),
  index("idx_sessions_subject_last_opened").on(t.subject_id, t.lastOpenedAt),
  uniqueIndex("uq_sessions_subject_assistant_number_type").on(t.subject_id, t.assistant_id, t.sessionNumber, t.sessionType),
]);

export const studentSubjects = pgTable("student_subjects", {
  id:         serial("id").primaryKey(),
  student_id: integer("student_id").notNull().references(() => students.id),
  subject_id: integer("subject_id").notNull().references(() => subjects.id),
  enrolledAt: timestamp("enrolledAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("student_subjects_student_subject_unique").on(t.student_id, t.subject_id),
  index("idx_student_subjects_subject_student").on(t.subject_id, t.student_id),
  index("idx_student_subjects_student_id").on(t.student_id),
  index("idx_student_subjects_enrolled").on(t.subject_id, t.enrolledAt.desc()),
]);

export const subjectAssistants = pgTable("subject_assistants", {
  id:           serial("id").primaryKey(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  assignedAt:   timestamp("assignedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("subject_assistants_subject_id_assistant_id_key").on(t.subject_id, t.assistant_id),
  index("idx_subject_assistants_assistant").on(t.assistant_id),
]);

export type SubjectRow          = typeof subjects.$inferSelect;
export type SessionRow          = typeof sessions.$inferSelect;
export type StudentSubjectRow   = typeof studentSubjects.$inferSelect;
export type SubjectAssistantRow = typeof subjectAssistants.$inferSelect;
