import {
  pgTable, serial, varchar, integer, timestamp, index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { students } from "./auth.schema";
import { subjects } from "./subject.schema";

export const projectTeams = pgTable("project_teams", {
  id:         serial("id").primaryKey(),
  subject_id: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 100 }).notNull(),
  scoreColumnId: integer("scoreColumnId"),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_project_teams_subject").on(t.subject_id),
]);

export const projectTeamMembers = pgTable("project_team_members", {
  id:         serial("id").primaryKey(),
  team_id:    integer("team_id").notNull().references(() => projectTeams.id, { onDelete: "cascade" }),
  // Denormalized copy of the team's subject so "one team per student per subject"
  // is a plain DB uniqueness guarantee instead of a race-prone service check.
  subject_id: integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  student_id: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  joinedAt:   timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_project_team_members_subject_student").on(t.subject_id, t.student_id),
  index("idx_project_team_members_team").on(t.team_id),
  index("idx_project_team_members_student").on(t.student_id),
]);

export type ProjectTeamRow       = typeof projectTeams.$inferSelect;
export type ProjectTeamMemberRow = typeof projectTeamMembers.$inferSelect;
