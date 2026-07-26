import {
  pgTable, serial, varchar, integer, boolean, text, timestamp, smallint,
} from "drizzle-orm/pg-core";

export const assistants = pgTable("assistants", {
  id:                serial("id").primaryKey(),
  email:             varchar("email", { length: 150 }).notNull().unique(),
  passwordHash:      text("passwordHash").notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull().default(""),
  isActive:          boolean("isActive").notNull().default(true),
  lastLoginAt:       timestamp("lastLoginAt", { withTimezone: true }),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt:         timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  universityId:      integer("universityId"),
  facultyId:         integer("facultyId"),
  departmentId:      integer("departmentId"),
  chairId:           integer("chairId"),
  lastSharedSeenAt:  timestamp("last_shared_seen_at", { withTimezone: true }),
  // Separate from lastSharedSeenAt so the documents and decks share badges clear independently —
  // opening one should not silently mark the other's new shares as seen.
  lastDeckSharedSeenAt: timestamp("last_deck_shared_seen_at", { withTimezone: true }),
  // Default true: preserves today's always-on behavior for the existing per-session summary mail.
  sessionSummaryEmailEnabled: boolean("sessionSummaryEmailEnabled").notNull().default(true),
  // Default false: new feature, opt-in only.
  weeklyDigestEmailEnabled:   boolean("weeklyDigestEmailEnabled").notNull().default(false),
});

export const students = pgTable("students", {
  id:                serial("id").primaryKey(),
  smer:              varchar("smer", { length: 10 }).notNull().default("PR"),
  // Not unique on its own — uniqueness is the partial index unique_student_enrollment
  // over (smer, indexNumber, enrollmentYear) WHERE allowDuplicateIndex = FALSE (see SQL).
  indexNumber:       integer("indexNumber").notNull(),
  enrollmentYear:    integer("enrollmentYear").notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  email:             varchar("email", { length: 150 }).notNull().unique(),
  passwordHash:      text("passwordHash").notNull(),
  grupa:             smallint("grupa"),
  isActive:          boolean("isActive").notNull().default(true),
  isApproved:        boolean("isApproved").notNull().default(false),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt:         timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  universityId:      integer("universityId"),
  facultyId:         integer("facultyId"),
  // Explicit admin override: when true, this row is exempt from the
  // (smer, indexNumber, enrollmentYear) uniqueness guard for the rare but
  // valid case of two students sharing the same index in the same direction/year.
  allowDuplicateIndex: boolean("allowDuplicateIndex").notNull().default(false),
  // Notification snooze (#86): while set and in the future, the unread badge reads 0 so exam-week
  // noise stops nagging. Notifications are still created and still listed — only the count is
  // muted, so nothing is lost and the student can read them whenever they choose.
  notificationsSnoozedUntil: timestamp("notifications_snoozed_until", { withTimezone: true }),
});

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

export type AssistantRow     = typeof assistants.$inferSelect;
export type StudentRow       = typeof students.$inferSelect;
export type SuperAdminRow    = typeof superAdmins.$inferSelect;
export type FacultyManagerRow = typeof facultyManagers.$inferSelect;
