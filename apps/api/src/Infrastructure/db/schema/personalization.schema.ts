import { mysqlTable, int, varchar, json, datetime, primaryKey, check } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import type { HomeLayout } from "../../../Domain/models/Personalization";

/**
 * One row per account. `user_id` points into the table of `user_role` (students, assistants,
 * faculty_managers, super_admins), so there is no foreign key. NULL columns mean "as designed".
 */
export const userPersonalization = mysqlTable("user_personalization", {
  userId:      int("user_id").notNull(),
  userRole:    varchar("user_role", { length: 16 }).notNull(),
  pinnedPages: json("pinned_pages").$type<string[]>(),
  homeLayout:  json("home_layout").$type<HomeLayout>(),
  updatedAt:   datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  primaryKey({ name: "pk_user_personalization", columns: [t.userRole, t.userId] }),
  check("user_personalization_role_check", sql`${t.userRole} IN ('student', 'assistant', 'faculty_manager', 'super_admin')`),
]);

export type UserPersonalizationRow = typeof userPersonalization.$inferSelect;
