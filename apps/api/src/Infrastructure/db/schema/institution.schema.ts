import { sql } from "drizzle-orm";
import { mysqlTable, int, boolean, longtext, datetime, varchar } from "drizzle-orm/mysql-core";
import { licenses } from "./license.schema";

export const universities = mysqlTable("universities", {
  id:               int("id").autoincrement().primaryKey(),
  name:             longtext("name").notNull(),
  shortName:        longtext("short_name").notNull(),
  city:             longtext("city"),
  country:          longtext("country").default(sql`('Serbia')`).$defaultFn(() => "Serbia"),
  contactEmail:     longtext("contact_email"),
  website:          longtext("website"),
  plan:             longtext("plan").notNull().default(sql`('starter')`).$defaultFn(() => "starter"),
  licenseActive:    boolean("license_active").default(false),
  licenseId:        int("license_id").references(() => licenses.id, { onDelete: "set null" }),
  licenseExpiresAt: datetime("license_expires_at", { mode: "date", fsp: 6 }),
  licenseUpdatedAt: datetime("license_updated_at", { mode: "date", fsp: 6 }),
  isActive:         boolean("is_active").default(true),
  createdAt:        datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
  // Opt-in BYOS (Bring Your Own Storage, institution plan only). Purely a status
  // mirror of the storage service's `provider_scope_bindings` row for this
  // institution's scope — the storage service is the source of truth for which
  // provider new uploads actually go to; these columns exist so the LMS admin
  // UI can show current status without an extra cross-service round trip on
  // every page load.
  byosStorageEnabled:  boolean("byos_storage_enabled").default(false),
  byosStorageProviderId: longtext("byos_storage_provider_id"),
  // Per-university retention overrides (months). NULL = use the global default constant
  // in RetentionService.ts. Keep in sync with RETENTION.md.
  notificationRetentionMonths:          int("notification_retention_months"),
  activityLogRetentionMonths:           int("activity_log_retention_months"),
  auditLogRetentionMonths:              int("audit_log_retention_months"),
  officeHoursRetentionMonths:           int("office_hours_retention_months"),
  quizAttemptPayloadRetentionMonths:    int("quiz_attempt_payload_retention_months"),
});

export const faculties = mysqlTable("faculties", {
  id:               int("id").autoincrement().primaryKey(),
  universityId:     int("university_id").notNull().references(() => universities.id),
  name:             longtext("name").notNull(),
  shortName:        longtext("short_name").notNull(),
  city:             longtext("city"),
  contactEmail:     longtext("contact_email"),
  website:          longtext("website"),
  plan:             longtext("plan").notNull().default(sql`('starter')`).$defaultFn(() => "starter"),
  licenseActive:    boolean("license_active").default(false),
  licenseId:        int("license_id").references(() => licenses.id, { onDelete: "set null" }),
  licenseExpiresAt: datetime("license_expires_at", { mode: "date", fsp: 6 }),
  licenseUpdatedAt: datetime("license_updated_at", { mode: "date", fsp: 6 }),
  isActive:         boolean("is_active").default(true),
  logoUrl:          longtext("logo_url"),
  createdAt:        datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
  byosStorageEnabled:  boolean("byos_storage_enabled").default(false),
  byosStorageProviderId: longtext("byos_storage_provider_id"),
});

export const departments = mysqlTable("departments", {
  id:        int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull().references(() => faculties.id),
  name:      longtext("name").notNull(),
  shortName: longtext("short_name"),
  isActive:  boolean("is_active").default(true),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
});

export const chairs = mysqlTable("chairs", {
  id:           int("id").autoincrement().primaryKey(),
  departmentId: int("department_id").notNull().references(() => departments.id, { onDelete: "cascade" }),
  name:         longtext("name").notNull(),
  shortName:    longtext("short_name"),
  isActive:     boolean("is_active").default(true),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
});

export const studyPrograms = mysqlTable("study_programs", {
  id:          int("id").autoincrement().primaryKey(),
  facultyId:   int("faculty_id").notNull().references(() => faculties.id),
  name:        longtext("name").notNull(),
  shortName:   varchar("short_name", { length: 20 }).notNull(),
  fullName:    longtext("full_name"),
  englishName: longtext("english_name"),
  isActive:    boolean("is_active").default(true),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
});

export type UniversityRow    = typeof universities.$inferSelect;
export type FacultyRow       = typeof faculties.$inferSelect;
export type DepartmentRow    = typeof departments.$inferSelect;
export type ChairRow         = typeof chairs.$inferSelect;
export type StudyProgramRow  = typeof studyPrograms.$inferSelect;
