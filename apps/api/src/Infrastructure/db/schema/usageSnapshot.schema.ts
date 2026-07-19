import { pgTable, serial, varchar, integer, bigint, timestamp, index } from "drizzle-orm/pg-core";

/** Monthly point-in-time capture of `InvoiceService.getUsageSnapshot()` output, written by a cron — the persistence layer that makes usage trend/forecast possible (nothing else in this repo stores historical usage). */
export const usageSnapshots = pgTable("usage_snapshots", {
  id:                 serial("id").primaryKey(),
  boundType:          varchar("bound_type", { length: 20 }).notNull(),
  boundId:            integer("bound_id").notNull(),
  activeStudentCount: integer("active_student_count").notNull(),
  storageBytesUsed:   bigint("storage_bytes_used", { mode: "number" }).notNull(),
  storageBytesQuota:  bigint("storage_bytes_quota", { mode: "number" }),
  capturedAt:         timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_usage_snapshots_bound_captured").on(t.boundType, t.boundId, t.capturedAt),
]);

export type UsageSnapshotRow = typeof usageSnapshots.$inferSelect;
