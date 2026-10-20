import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, bigint, datetime, index } from "drizzle-orm/mysql-core";

/** Monthly point-in-time capture of `InvoiceService.getUsageSnapshot()` output, written by a cron — the persistence layer that makes usage trend/forecast possible (nothing else in this repo stores historical usage). */
export const usageSnapshots = mysqlTable("usage_snapshots", {
  id:                 int("id").autoincrement().primaryKey(),
  boundType:          varchar("bound_type", { length: 20 }).notNull(),
  boundId:            int("bound_id").notNull(),
  activeStudentCount: int("active_student_count").notNull(),
  storageBytesUsed:   bigint("storage_bytes_used", { mode: "number" }).notNull(),
  storageBytesQuota:  bigint("storage_bytes_quota", { mode: "number" }),
  capturedAt:         datetime("captured_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_usage_snapshots_bound_captured").on(t.boundType, t.boundId, t.capturedAt),
]);

export type UsageSnapshotRow = typeof usageSnapshots.$inferSelect;
