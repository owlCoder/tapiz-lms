import { sql } from "drizzle-orm";
import { mysqlTable, varchar, datetime } from "drizzle-orm/mysql-core";

/**
 * One row per storage scope (e.g. `lms/faculty:42`) that has ever crossed into
 * `warning`/`exceeded`. Tracks only the last-alerted state so the cron only sends a new
 * email on a state *transition* (ok→warning, warning→exceeded), never every single day
 * while a faculty sits at the same level — see `StorageQuotaAlertService`.
 */
export const storageQuotaAlerts = mysqlTable("storage_quota_alerts", {
  scope:         varchar("scope", { length: 200 }).primaryKey(),
  lastState:     varchar("last_state", { length: 16 }).notNull(),
  lastAlertedAt: datetime("last_alerted_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
});

export type StorageQuotaAlertRow = typeof storageQuotaAlerts.$inferSelect;
