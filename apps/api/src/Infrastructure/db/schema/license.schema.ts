import { sql } from "drizzle-orm";
import { mysqlTable, int, bigint, boolean, longtext, datetime, varchar, index, uniqueIndex, type AnyMySqlColumn } from "drizzle-orm/mysql-core";
import { superAdmins } from "./auth.schema";

export const licenses = mysqlTable("licenses", {
  id:                  int("id").autoincrement().primaryKey(),
  key:                 varchar("key", { length: 32 }).notNull(),
  plan:                varchar("plan", { length: 32 }).notNull(),
  status:              varchar("status", { length: 24 }).notNull().default("unused"),
  maxSubjects:         int("max_subjects"),
  maxStorageBytes:     bigint("max_storage_bytes", { mode: "number" }),
  boundType:           varchar("bound_type", { length: 24 }),
  boundId:             int("bound_id"),
  issuedToEmail:       longtext("issued_to_email"),
  notes:               longtext("notes"),
  discountNote:        longtext("discount_note"),
  isTrial:             boolean("is_trial").notNull().default(false),
  trialDays:           int("trial_days"),
  issuedBy:            int("issued_by").references(() => superAdmins.id, { onDelete: "set null" }),
  issuedAt:            datetime("issued_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  activatedAt:         datetime("activated_at", { mode: "date", fsp: 6 }),
  expiresAt:           datetime("expires_at", { mode: "date", fsp: 6 }),
  lastReminderSentAt:  datetime("last_reminder_sent_at", { mode: "date", fsp: 6 }),
  revokedAt:           datetime("revoked_at", { mode: "date", fsp: 6 }),
  revokedReason:       longtext("revoked_reason"),
  supersedesLicenseId: int("supersedes_license_id").references((): AnyMySqlColumn => licenses.id, { onDelete: "set null" }),
  createdAt:           datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:           datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("licenses_key_unique").on(t.key),
  index("idx_licenses_status_plan").on(t.status, t.plan),
  index("idx_licenses_bound").on(t.boundType, t.boundId),
  index("idx_licenses_expires").on(t.expiresAt),
]);

export type LicenseRow = typeof licenses.$inferSelect;
