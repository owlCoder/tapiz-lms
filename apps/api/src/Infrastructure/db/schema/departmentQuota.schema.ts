import { sql } from "drizzle-orm";
import { mysqlTable, int, bigint, datetime, uniqueIndex } from "drizzle-orm/mysql-core";
import { departments } from "./institution.schema";

/** One row per department that has an explicit quota carved out of its faculty's overall plan/license quota — see `DepartmentQuotaService`. */
export const departmentQuotaAllocations = mysqlTable("department_quota_allocations", {
  id:              int("id").autoincrement().primaryKey(),
  departmentId:    int("department_id").notNull().references(() => departments.id),
  maxStorageBytes: bigint("max_storage_bytes", { mode: "number" }),
  maxLicenseSeats: int("max_license_seats"),
  createdBy:       int("created_by").notNull(),
  createdAt:       datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:       datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("department_quota_allocations_department_id_unique").on(t.departmentId),
]);

export type DepartmentQuotaAllocationRow = typeof departmentQuotaAllocations.$inferSelect;
