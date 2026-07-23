import {
  pgTable, serial, integer, boolean, text, timestamp, varchar,
} from "drizzle-orm/pg-core";
import { licenses } from "./license.schema";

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
  licenseId:        integer("license_id").references(() => licenses.id, { onDelete: "set null" }),
  licenseExpiresAt: timestamp("license_expires_at", { withTimezone: true }),
  licenseUpdatedAt: timestamp("license_updated_at", { withTimezone: true }),
  isActive:         boolean("is_active").default(true),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
  // Opt-in BYOS (Bring Your Own Storage, institution plan only). Purely a status
  // mirror of the storage service's `provider_scope_bindings` row for this
  // institution's scope — the storage service is the source of truth for which
  // provider new uploads actually go to; these columns exist so the LMS admin
  // UI can show current status without an extra cross-service round trip on
  // every page load.
  byosStorageEnabled:  boolean("byos_storage_enabled").default(false),
  byosStorageProviderId: text("byos_storage_provider_id"),
  // Per-university retention overrides (months). NULL = use the global default constant
  // in RetentionService.ts. Keep in sync with RETENTION.md.
  notificationRetentionMonths:          integer("notification_retention_months"),
  activityLogRetentionMonths:           integer("activity_log_retention_months"),
  auditLogRetentionMonths:              integer("audit_log_retention_months"),
  officeHoursRetentionMonths:           integer("office_hours_retention_months"),
  quizAttemptPayloadRetentionMonths:    integer("quiz_attempt_payload_retention_months"),
});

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
  licenseId:        integer("license_id").references(() => licenses.id, { onDelete: "set null" }),
  licenseExpiresAt: timestamp("license_expires_at", { withTimezone: true }),
  licenseUpdatedAt: timestamp("license_updated_at", { withTimezone: true }),
  isActive:         boolean("is_active").default(true),
  logoUrl:          text("logo_url"),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
  byosStorageEnabled:  boolean("byos_storage_enabled").default(false),
  byosStorageProviderId: text("byos_storage_provider_id"),
});

export const departments = pgTable("departments", {
  id:        serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull().references(() => faculties.id),
  name:      text("name").notNull(),
  shortName: text("short_name"),
  isActive:  boolean("is_active").default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const chairs = pgTable("chairs", {
  id:           serial("id").primaryKey(),
  departmentId: integer("department_id").notNull().references(() => departments.id, { onDelete: "cascade" }),
  name:         text("name").notNull(),
  shortName:    text("short_name"),
  isActive:     boolean("is_active").default(true),
  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const studyPrograms = pgTable("study_programs", {
  id:          serial("id").primaryKey(),
  facultyId:   integer("faculty_id").notNull().references(() => faculties.id),
  name:        text("name").notNull(),
  shortName:   varchar("short_name", { length: 20 }).notNull(),
  fullName:    text("full_name"),
  englishName: text("english_name"),
  isActive:    boolean("is_active").default(true),
  createdAt:   timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export type UniversityRow    = typeof universities.$inferSelect;
export type FacultyRow       = typeof faculties.$inferSelect;
export type DepartmentRow    = typeof departments.$inferSelect;
export type ChairRow         = typeof chairs.$inferSelect;
export type StudyProgramRow  = typeof studyPrograms.$inferSelect;
