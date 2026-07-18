import { pgTable, serial, integer, bigint, boolean, text, timestamp, varchar, index, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";
import { superAdmins } from "./auth.schema";

export const licenses = pgTable("licenses", {
  id:                  serial("id").primaryKey(),
  key:                 varchar("key", { length: 32 }).notNull(),
  plan:                varchar("plan", { length: 32 }).notNull(),
  status:              varchar("status", { length: 24 }).notNull().default("unused"),
  maxSubjects:         integer("max_subjects"),
  maxStorageBytes:     bigint("max_storage_bytes", { mode: "number" }),
  boundType:           varchar("bound_type", { length: 24 }),
  boundId:             integer("bound_id"),
  issuedToEmail:       text("issued_to_email"),
  notes:               text("notes"),
  discountNote:        text("discount_note"),
  isTrial:             boolean("is_trial").notNull().default(false),
  trialDays:           integer("trial_days"),
  issuedBy:            integer("issued_by").references(() => superAdmins.id, { onDelete: "set null" }),
  issuedAt:            timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
  activatedAt:         timestamp("activated_at", { withTimezone: true }),
  expiresAt:           timestamp("expires_at", { withTimezone: true }),
  lastReminderSentAt:  timestamp("last_reminder_sent_at", { withTimezone: true }),
  revokedAt:           timestamp("revoked_at", { withTimezone: true }),
  revokedReason:       text("revoked_reason"),
  supersedesLicenseId: integer("supersedes_license_id").references((): AnyPgColumn => licenses.id, { onDelete: "set null" }),
  createdAt:           timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:           timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("licenses_key_unique").on(t.key),
  index("idx_licenses_status_plan").on(t.status, t.plan),
  index("idx_licenses_bound").on(t.boundType, t.boundId),
  index("idx_licenses_expires").on(t.expiresAt),
]);

export type LicenseRow = typeof licenses.$inferSelect;
