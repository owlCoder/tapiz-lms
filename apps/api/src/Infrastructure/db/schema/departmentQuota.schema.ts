import { pgTable, serial, integer, bigint, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { departments } from "./institution.schema";

/** One row per department that has an explicit quota carved out of its faculty's overall plan/license quota — see `DepartmentQuotaService`. */
export const departmentQuotaAllocations = pgTable("department_quota_allocations", {
  id:              serial("id").primaryKey(),
  departmentId:    integer("department_id").notNull().references(() => departments.id),
  maxStorageBytes: bigint("max_storage_bytes", { mode: "number" }),
  maxLicenseSeats: integer("max_license_seats"),
  createdBy:       integer("created_by").notNull(),
  createdAt:       timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:       timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("department_quota_allocations_department_id_unique").on(t.departmentId),
]);

export type DepartmentQuotaAllocationRow = typeof departmentQuotaAllocations.$inferSelect;
