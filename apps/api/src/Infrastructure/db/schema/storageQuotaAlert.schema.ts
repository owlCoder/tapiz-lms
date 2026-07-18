import { pgTable, varchar, timestamp } from "drizzle-orm/pg-core";

/**
 * One row per storage scope (e.g. `lms/faculty:42`) that has ever crossed into
 * `warning`/`exceeded`. Tracks only the last-alerted state so the cron only sends a new
 * email on a state *transition* (ok→warning, warning→exceeded), never every single day
 * while a faculty sits at the same level — see `StorageQuotaAlertService`.
 */
export const storageQuotaAlerts = pgTable("storage_quota_alerts", {
  scope:         varchar("scope", { length: 200 }).primaryKey(),
  lastState:     varchar("last_state", { length: 16 }).notNull(),
  lastAlertedAt: timestamp("last_alerted_at", { withTimezone: true }).notNull().defaultNow(),
});

export type StorageQuotaAlertRow = typeof storageQuotaAlerts.$inferSelect;
