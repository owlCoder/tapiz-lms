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
  departmentId: integer("department_id").notNull().references(() => departments.id),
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
