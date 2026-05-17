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
  // Plan sistem (Etapa 1)
  plan: text("plan").notNull().default("pro"),
  planExpiresAt: timestamp("planExpiresAt", { withTimezone: true }),
  planUpdatedAt: timestamp("planUpdatedAt", { withTimezone: true }),
  // Institucionalna pripadnost (Etapa 4 — FK se dodaju po kreiranju tabela)
  universityId: integer("universityId"),
  facultyId: integer("facultyId"),
  departmentId: integer("departmentId"),
  chairId: integer("chairId"),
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
  universityId: integer("universityId"),
  facultyId: integer("facultyId"),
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

// ── Notifications (broadcast model) ───────────────────────────────────────────────
// One row per send action; recipients are tracked separately in notification_reads.
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  subject_id: integer("subject_id").references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  type: varchar("type", { length: 50 }).notNull().default("ABSENCE_WARNING"),
  message: text("message").notNull(),
  // null = broadcast to all enrolled; non-null = targeted to one student
  target_student_id: integer("target_student_id").references(() => students.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_notif_subject").on(t.subject_id, t.createdAt),
]);

// Tracks which students have read which broadcast notifications.
// A student is a "recipient" (enrolled or targeted). Absence of a row = unread.
export const notificationReads = pgTable("notification_reads", {
  notification_id: integer("notification_id").notNull().references(() => notifications.id, { onDelete: "cascade" }),
  student_id: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  readAt: timestamp("readAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_notif_read").on(t.notification_id, t.student_id),
  index("idx_notif_read_student").on(t.student_id),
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

// ── Question Banks ──────────────────────────────────────────────────────────────
export const questionBanks = pgTable("question_banks", {
  id:          serial("id").primaryKey(),
  name:        varchar("name", { length: 200 }).notNull(),
  subject_id:  integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:   timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_question_banks_subject").on(t.subject_id),
  index("idx_question_banks_assistant").on(t.assistant_id),
]);

// ── Questions ───────────────────────────────────────────────────────────────────
export const questions = pgTable("questions", {
  id:          serial("id").primaryKey(),
  bank_id:     integer("bank_id").notNull().references(() => questionBanks.id, { onDelete: "cascade" }),
  text:        text("text").notNull(),
  type:        varchar("type", { length: 20 }).notNull().default("single"), // single | multiple | truefalse
  points:      doublePrecision("points").notNull().default(1),
  explanation: text("explanation"),
  position:    integer("position").notNull().default(0),
  createdAt:   timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_questions_bank").on(t.bank_id),
]);

// ── Question Options ─────────────────────────────────────────────────────────────
export const questionOptions = pgTable("question_options", {
  id:          serial("id").primaryKey(),
  question_id: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  text:        varchar("text", { length: 500 }).notNull(),
  is_correct:  boolean("is_correct").notNull().default(false),
  position:    integer("position").notNull().default(0),
}, (t) => [
  index("idx_question_options_question").on(t.question_id),
]);

// ── Quizzes ─────────────────────────────────────────────────────────────────────
export const quizzes = pgTable("quizzes", {
  id:              serial("id").primaryKey(),
  title:           varchar("title", { length: 300 }).notNull(),
  subject_id:      integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:    integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  opensAt:         timestamp("opensAt", { withTimezone: true }),
  closesAt:        timestamp("closesAt", { withTimezone: true }),
  durationMinutes: integer("durationMinutes"),
  maxAttempts:     smallint("maxAttempts").notNull().default(1),
  shuffleQuestions: boolean("shuffleQuestions").notNull().default(false),
  shuffleOptions:  boolean("shuffleOptions").notNull().default(false),
  showResultsAfter: varchar("showResultsAfter", { length: 20 }).notNull().default("submission"), // submission | closing
  scoreColumnId:   integer("scoreColumnId"),
  penaltyPercent:  doublePrecision("penaltyPercent"),
  createdAt:       timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:       timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_quizzes_subject").on(t.subject_id),
  index("idx_quizzes_opens_closes").on(t.subject_id, t.opensAt, t.closesAt),
]);

// ── Quiz Questions ───────────────────────────────────────────────────────────────
export const quizQuestions = pgTable("quiz_questions", {
  id:          serial("id").primaryKey(),
  quiz_id:     integer("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  question_id: integer("question_id").notNull().references(() => questions.id, { onDelete: "restrict" }),
  position:    integer("position").notNull().default(0),
}, (t) => [
  index("idx_quiz_questions_quiz").on(t.quiz_id),
  uniqueIndex("idx_quiz_questions_unique").on(t.quiz_id, t.question_id),
]);

// ── Quiz Attempts ────────────────────────────────────────────────────────────────
export const quizAttempts = pgTable("quiz_attempts", {
  id:               serial("id").primaryKey(),
  quiz_id:          integer("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  student_id:       integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  questionOrder:    jsonb("questionOrder").notNull().default([]),  // ordered question_ids for this attempt
  optionOrders:     jsonb("optionOrders").notNull().default({}),   // {questionId: [optionId,...]}
  startedAt:        timestamp("startedAt", { withTimezone: true }).notNull().defaultNow(),
  submittedAt:      timestamp("submittedAt", { withTimezone: true }),
  score:            doublePrecision("score"),
  maxScore:         doublePrecision("maxScore"),
}, (t) => [
  index("idx_quiz_attempts_quiz_student").on(t.quiz_id, t.student_id),
  index("idx_quiz_attempts_student").on(t.student_id),
]);

// ── Attempt Answers ──────────────────────────────────────────────────────────────
export const attemptAnswers = pgTable("attempt_answers", {
  id:            serial("id").primaryKey(),
  attempt_id:    integer("attempt_id").notNull().references(() => quizAttempts.id, { onDelete: "cascade" }),
  question_id:   integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedOptions: jsonb("selectedOptions").notNull().default([]), // [optionId, ...]
}, (t) => [
  index("idx_attempt_answers_attempt").on(t.attempt_id),
  uniqueIndex("idx_attempt_answers_unique").on(t.attempt_id, t.question_id),
]);

// ── Practical Activities ─────────────────────────────────────────────────────────
export const practicalActivities = pgTable("practical_activities", {
  id:              serial("id").primaryKey(),
  subject_id:      integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  assistant_id:    integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  title:           varchar("title", { length: 300 }).notNull(),
  activityType:    varchar("activityType", { length: 100 }).notNull().default("kolokvijum"),
  description:     text("description").notNull().default(""),
  visibleFrom:     timestamp("visibleFrom", { withTimezone: true }),
  uploadsOpenAt:   timestamp("uploadsOpenAt", { withTimezone: true }),
  uploadsCloseAt:  timestamp("uploadsCloseAt", { withTimezone: true }),
  allowedMimeTypes: jsonb("allowedMimeTypes").notNull().default([]),
  maxFileSizeMb:   smallint("maxFileSizeMb").notNull().default(10),
  scoreColumnId:   integer("scoreColumnId"),
  createdAt:       timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:       timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_practical_activities_subject").on(t.subject_id),
]);

// ── Activity Attachments (zadatak fajlovi koje kači asistent) ───────────────────
export const activityAttachments = pgTable("activity_attachments", {
  id:           serial("id").primaryKey(),
  activity_id:  integer("activity_id").notNull().references(() => practicalActivities.id, { onDelete: "cascade" }),
  fileId:       varchar("fileId", { length: 512 }).notNull(),
  fileName:     varchar("fileName", { length: 300 }).notNull(),
  mimeType:     varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:         integer("size").notNull().default(0),
  uploadedAt:   timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_activity_attachments_activity").on(t.activity_id),
]);

// ── Activity Submissions (predaje studenata) ─────────────────────────────────────
export const activitySubmissions = pgTable("activity_submissions", {
  id:           serial("id").primaryKey(),
  activity_id:  integer("activity_id").notNull().references(() => practicalActivities.id, { onDelete: "cascade" }),
  student_id:   integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  score:        doublePrecision("score"),
  comment:      text("comment"),
  submittedAt:  timestamp("submittedAt", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updatedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_activity_submissions_activity").on(t.activity_id),
  uniqueIndex("idx_activity_submissions_unique").on(t.activity_id, t.student_id),
]);

// ── Submission Files ─────────────────────────────────────────────────────────────
export const submissionFiles = pgTable("submission_files", {
  id:             serial("id").primaryKey(),
  submission_id:  integer("submission_id").notNull().references(() => activitySubmissions.id, { onDelete: "cascade" }),
  fileId:         varchar("fileId", { length: 512 }).notNull(),
  fileName:       varchar("fileName", { length: 300 }).notNull(),
  mimeType:       varchar("mimeType", { length: 127 }).notNull().default("application/octet-stream"),
  size:           integer("size").notNull().default(0),
  uploadedAt:     timestamp("uploadedAt", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_submission_files_submission").on(t.submission_id),
]);

// ── Super Admins ────────────────────────────────────────────────────────────
export const superAdmins = pgTable("super_admins", {
  id:                serial("id").primaryKey(),
  email:             text("email").notNull().unique(),
  passwordHash:      text("password_hash").notNull(),
  firstName:         text("first_name").notNull(),
  lastName:          text("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   text("two_factor_method").default("totp"),
  totpSecret:        text("totp_secret"),
  totpRecoveryCodes: text("totp_recovery_codes"),
  lastLoginAt:       timestamp("last_login_at", { withTimezone: true }),
  isActive:          boolean("is_active").default(true),
  createdAt:         timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Faculty Managers ─────────────────────────────────────────────────────────
export const facultyManagers = pgTable("faculty_managers", {
  id:                serial("id").primaryKey(),
  facultyId:         integer("faculty_id").notNull(),
  email:             text("email").notNull().unique(),
  passwordHash:      text("password_hash").notNull(),
  firstName:         text("first_name").notNull(),
  lastName:          text("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   text("two_factor_method").default("totp"),
  totpSecret:        text("totp_secret"),
  totpRecoveryCodes: text("totp_recovery_codes"),
  lastLoginAt:       timestamp("last_login_at", { withTimezone: true }),
  isActive:          boolean("is_active").default(true),
  createdAt:         timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Universities ────────────────────────────────────────────────────────────
export const universities = pgTable("universities", {
  id:               serial("id").primaryKey(),
  name:             text("name").notNull(),
  shortName:        text("short_name").notNull(),
  city:             text("city"),
  country:          text("country").default("Serbia"),
  contactEmail:     text("contact_email"),
  website:          text("website"),
  plan:             text("plan").notNull().default("starter"),
  licenseActive:    boolean("license_active").default(false),
  licenseExpiresAt: timestamp("license_expires_at", { withTimezone: true }),
  licenseUpdatedAt: timestamp("license_updated_at", { withTimezone: true }),
  isActive:         boolean("is_active").default(true),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Faculties ───────────────────────────────────────────────────────────────
export const faculties = pgTable("faculties", {
  id:               serial("id").primaryKey(),
  universityId:     integer("university_id").notNull().references(() => universities.id),
  name:             text("name").notNull(),
  shortName:        text("short_name").notNull(),
  city:             text("city"),
  contactEmail:     text("contact_email"),
  website:          text("website"),
  plan:             text("plan").notNull().default("starter"),
  licenseActive:    boolean("license_active").default(false),
  licenseExpiresAt: timestamp("license_expires_at", { withTimezone: true }),
  licenseUpdatedAt: timestamp("license_updated_at", { withTimezone: true }),
  isActive:         boolean("is_active").default(true),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Departments ─────────────────────────────────────────────────────────────
export const departments = pgTable("departments", {
  id:        serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull().references(() => faculties.id),
  name:      text("name").notNull(),
  shortName: text("short_name"),
  isActive:  boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ── Chairs ──────────────────────────────────────────────────────────────────
export const chairs = pgTable("chairs", {
  id:           serial("id").primaryKey(),
  departmentId: integer("department_id").notNull().references(() => departments.id),
  name:         text("name").notNull(),
  shortName:    text("short_name"),
  isActive:     boolean("is_active").default(true),
  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});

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
export type NotificationReadRow = typeof notificationReads.$inferSelect;
export type SheetVersionRow     = typeof sheetVersions.$inferSelect;
export type PostRow             = typeof posts.$inferSelect;
export type PostAttachmentRow   = typeof postAttachments.$inferSelect;
export type QuestionBankRow         = typeof questionBanks.$inferSelect;
export type QuestionRow             = typeof questions.$inferSelect;
export type QuestionOptionRow       = typeof questionOptions.$inferSelect;
export type QuizRow                 = typeof quizzes.$inferSelect;
export type QuizQuestionRow         = typeof quizQuestions.$inferSelect;
export type QuizAttemptRow          = typeof quizAttempts.$inferSelect;
export type AttemptAnswerRow        = typeof attemptAnswers.$inferSelect;
export type PracticalActivityRow    = typeof practicalActivities.$inferSelect;
export type ActivityAttachmentRow   = typeof activityAttachments.$inferSelect;
export type ActivitySubmissionRow   = typeof activitySubmissions.$inferSelect;
export type SubmissionFileRow       = typeof submissionFiles.$inferSelect;
export type SuperAdminRow           = typeof superAdmins.$inferSelect;
export type FacultyManagerRow       = typeof facultyManagers.$inferSelect;
export type UniversityRow           = typeof universities.$inferSelect;
export type FacultyRow              = typeof faculties.$inferSelect;
export type DepartmentRow           = typeof departments.$inferSelect;
export type ChairRow                = typeof chairs.$inferSelect;
