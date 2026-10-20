import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const projectTeams = mysqlTable("project_teams", {
  id:         int("id").autoincrement().primaryKey(),
  subject_id: int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 100 }).notNull(),
  scoreColumnId: int("scoreColumnId"),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_project_teams_subject").on(t.subject_id),
]);

export const projectTeamMembers = mysqlTable("project_team_members", {
  id:         int("id").autoincrement().primaryKey(),
  team_id:    int("team_id").notNull().references(() => projectTeams.id, { onDelete: "cascade" }),
  // Denormalized copy of the team's subject so "one team per student per subject"
  // is a plain DB uniqueness guarantee instead of a race-prone service check.
  subject_id: int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  student_id: int("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  joinedAt:   datetime("joined_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_project_team_members_subject_student").on(t.subject_id, t.student_id),
  index("idx_project_team_members_team").on(t.team_id),
  index("idx_project_team_members_student").on(t.student_id),
]);

export type ProjectTeamRow       = typeof projectTeams.$inferSelect;
export type ProjectTeamMemberRow = typeof projectTeamMembers.$inferSelect;
