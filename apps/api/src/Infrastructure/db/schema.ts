import {
  pgTable, serial, varchar, integer, boolean, text, smallint,
  doublePrecision, json, jsonb, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";

// ── Assistants ─────────────────────────────────────────────────────────────────
export const assistants = pgTable("assistants", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  passwordHash: text("passwordHash").notNull(),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  isActive: boolean("isActive").notNull().default(true),
  lastLoginAt: timestamp("lastLoginAt", { withTimezone: true }),
  twoFactorEnabled: boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod: varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret: text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
});

// ── Students ───────────────────────────────────────────────────────────────────
export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  smer: varchar("smer", { length: 10 }).notNull().default("PR"),
  indexNumber: integer("indexNumber").notNull().unique(),
  enrollmentYear: integer("enrollmentYear").notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  passwordHash: text("passwordHash").notNull(),
  grupa: smallint("grupa"),
  isActive: boolean("isActive").notNull().default(true),
  twoFactorEnabled: boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod: varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret: text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_students_index_number").on(t.indexNumber),
]);

// ── Subjects ───────────────────────────────────────────────────────────────────
export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  code: varchar("code", { length: 20 }).notNull(),
  academicYear: varchar("academic_year", { length: 9 }).notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  absenceThreshold: integer("absenceThreshold").notNull().default(5),
  isActive: boolean("isActive").notNull().default(true),
  allowSelfEnrollment: boolean("allowSelfEnrollment").notNull().default(false),
  smer: varchar("smer", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id),
}, (t) => [
  index("idx_subjects_assistant_active").on(t.assistant_id, t.isActive),
  index("idx_subjects_sort_order").on(t.assistant_id, t.sortOrder),
]);

// ── Sessions ───────────────────────────────────────────────────────────────────
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  sessionNumber: integer("sessionNumber").notNull(),
  qrToken: varchar("qrToken", { length: 255 }).notNull().unique(),
  qrExpiresAt: timestamp("qrExpiresAt", { withTimezone: true }).notNull(),
  isActive: boolean("isActive").notNull().default(true),
  sessionType: varchar("sessionType", { length: 50 }).notNull().default("Računarske vežbe"),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id),
}, (t) => [
  index("idx_sessions_qr_token").on(t.qrToken),
  index("idx_sessions_subject_number").on(t.subject_id, t.sessionNumber),
  index("idx_sessions_active_expires").on(t.subject_id, t.isActive, t.qrExpiresAt),
]);

// ── Attendances ─────────────────────────────────────────────────────────────────
export const attendances = pgTable("attendances", {
  id: serial("id").primaryKey(),
  student_id: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  session_id: integer("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  recordedAt: timestamp("recordedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("attendances_student_session_unique").on(t.student_id, t.session_id),
]);

// ── StudentSubjects ─────────────────────────────────────────────────────────────
export const studentSubjects = pgTable("student_subjects", {
  id: serial("id").primaryKey(),
  student_id: integer("student_id").notNull().references(() => students.id),
  subject_id: integer("subject_id").notNull().references(() => subjects.id),
  enrolledAt: timestamp("enrolledAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("student_subjects_student_subject_unique").on(t.student_id, t.subject_id),
  index("idx_student_subjects_subject_student").on(t.subject_id, t.student_id),
  index("idx_student_subjects_student_id").on(t.student_id),
  index("idx_student_subjects_enrolled").on(t.subject_id, t.enrolledAt),
]);

// ── SubjectAssistants ───────────────────────────────────────────────────────────
export const subjectAssistants = pgTable("subject_assistants", {
  id: serial("id").primaryKey(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assignedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_subject_assistants_lookup").on(t.subject_id, t.assistant_id),
]);

// ── ScoreSheets ─────────────────────────────────────────────────────────────────
export const scoreSheets = pgTable("score_sheets", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id),
}, (t) => [
  index("idx_score_sheets_subject").on(t.subject_id),
]);

// ── ScoreColumns ────────────────────────────────────────────────────────────────
export const scoreColumns = pgTable("score_columns", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 20 }).notNull().default("number"),
  formula: varchar("formula", { length: 500 }),
  position: integer("position").notNull().default(0),
  maxPoints: doublePrecision("maxPoints"),
  isHidden: boolean("isHidden").notNull().default(false),
  sheet_id: integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_columns_sheet").on(t.sheet_id),
]);

// ── ScoreRows ───────────────────────────────────────────────────────────────────
export const scoreRows = pgTable("score_rows", {
  id: serial("id").primaryKey(),
  position: integer("position").notNull().default(0),
  studentId: integer("studentId"),
  studentName: varchar("studentName", { length: 150 }),
  indexNumber: varchar("indexNumber", { length: 30 }),
  transferredFromYear: varchar("transferredFromYear", { length: 20 }),
  sheet_id: integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_rows_sheet").on(t.sheet_id),
  index("idx_score_rows_student_id").on(t.studentId),
]);

// ── ScoreCells ──────────────────────────────────────────────────────────────────
export const scoreCells = pgTable("score_cells", {
  id: serial("id").primaryKey(),
  value: varchar("value", { length: 500 }),
  row_id: integer("row_id").notNull().references(() => scoreRows.id, { onDelete: "cascade" }),
  column_id: integer("column_id").notNull().references(() => scoreColumns.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_score_cells_row").on(t.row_id),
  uniqueIndex("idx_score_cells_row_col").on(t.row_id, t.column_id),
]);

// ── Forms ───────────────────────────────────────────────────────────────────────
export const forms = pgTable("forms", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  publicToken: varchar("publicToken", { length: 64 }).notNull().unique(),
  isActive: boolean("isActive").notNull().default(true),
  openAt: timestamp("openAt", { withTimezone: true }),
  closeAt: timestamp("closeAt", { withTimezone: true }),
  assistantId: integer("assistant_id").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
});

// ── FormQuestions ────────────────────────────────────────────────────────────────
export const formQuestions = pgTable("form_questions", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 300 }).notNull(),
  type: varchar("type", { length: 20 }).notNull().default("text"),
  required: boolean("required").notNull().default(false),
  options: json("options"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
});

// ── FormResponses ─────────────────────────────────────────────────────────────────
export const formResponses = pgTable("form_responses", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  answers: jsonb("answers").notNull().default({}),
  submittedAt: timestamp("submittedAt", { withTimezone: true }).notNull().defaultNow(),
  ip: varchar("ip", { length: 45 }),
});

// ── Notifications ─────────────────────────────────────────────────────────────────
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  student_id: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  subject_id: integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }).notNull().default("ABSENCE_WARNING"),
  message: text("message").notNull(),
  isRead: boolean("isRead").notNull().default(false),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_notifications_student_read").on(t.student_id, t.isRead, t.createdAt),
]);

// ── SheetVersions ──────────────────────────────────────────────────────────────────
export const sheetVersions = pgTable("sheet_versions", {
  id: serial("id").primaryKey(),
  label: varchar("label", { length: 200 }).notNull(),
  snapshot: jsonb("snapshot").notNull(),
  parentVersionId: integer("parentVersionId"),
  isFullSnapshot: boolean("isFullSnapshot").notNull().default(true),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  sheet_id: integer("sheet_id").notNull().references(() => scoreSheets.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
}, (t) => [
  index("idx_sheet_versions_sheet").on(t.sheet_id, t.createdAt),
]);

// ── Posts ───────────────────────────────────────────────────────────────────────
export const posts = pgTable("posts", {
  id:          serial("id").primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  content:     text("content").notNull(),
  isPublished: boolean("isPublished").notNull().default(false),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:   timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_posts_subject").on(t.subject_id),
  index("idx_posts_subject_created").on(t.subject_id, t.createdAt),
  index("idx_posts_assistant").on(t.assistant_id),
]);

// ── PostAttachments ─────────────────────────────────────────────────────────────
export const postAttachments = pgTable("post_attachments", {
  id:         serial("id").primaryKey(),
  post_id:    integer("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  fileId:     varchar("fileId", { length: 512 }).notNull(),
  fileName:   varchar("fileName", { length: 300 }).notNull(),
  mimeType:   varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:       integer("size").notNull().default(0),
  uploadedAt: timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_post_attachments_post").on(t.post_id),
]);

// ── Materials ───────────────────────────────────────────────────────────────────
export const materials = pgTable("materials", {
  id:          serial("id").primaryKey(),
  title:       varchar("title", { length: 300 }).notNull(),
  description: text("description").notNull().default(""),
  folder:      varchar("folder", { length: 200 }).notNull().default(""),
  sortOrder:   integer("sortOrder").notNull().default(0),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:   timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_materials_subject").on(t.subject_id),
  index("idx_materials_subject_folder").on(t.subject_id, t.folder),
  index("idx_materials_assistant").on(t.assistant_id),
]);

// ── MaterialAttachments ─────────────────────────────────────────────────────────
export const materialAttachments = pgTable("material_attachments", {
  id:           serial("id").primaryKey(),
  material_id:  integer("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  fileId:       varchar("fileId", { length: 512 }).notNull(),
  fileName:     varchar("fileName", { length: 300 }).notNull(),
  mimeType:     varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:         integer("size").notNull().default(0),
  uploadedAt:   timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_material_attachments_material").on(t.material_id),
]);

// ── Inferred types ──────────────────────────────────────────────────────────────
export type AssistantRow = typeof assistants.$inferSelect;
export type StudentRow = typeof students.$inferSelect;
export type SubjectRow = typeof subjects.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type AttendanceRow = typeof attendances.$inferSelect;
export type StudentSubjectRow = typeof studentSubjects.$inferSelect;
export type SubjectAssistantRow = typeof subjectAssistants.$inferSelect;
export type ScoreSheetRow = typeof scoreSheets.$inferSelect;
export type ScoreColumnRow = typeof scoreColumns.$inferSelect;
export type ScoreRowRow = typeof scoreRows.$inferSelect;
export type ScoreCellRow = typeof scoreCells.$inferSelect;
export type FormRow = typeof forms.$inferSelect;
export type FormQuestionRow = typeof formQuestions.$inferSelect;
export type FormResponseRow = typeof formResponses.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type SheetVersionRow     = typeof sheetVersions.$inferSelect;
export type PostRow             = typeof posts.$inferSelect;
export type PostAttachmentRow   = typeof postAttachments.$inferSelect;
