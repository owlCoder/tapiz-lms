import { pgTable, serial, varchar, text, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const incidentSeverityEnum = pgEnum("incident_severity", ["minor", "major", "critical"]);
export const incidentStatusEnum   = pgEnum("incident_status",   ["investigating", "identified", "monitoring", "resolved"]);

export const incidents = pgTable("incidents", {
  id:         serial("id").primaryKey(),
  title:      varchar("title", { length: 200 }).notNull(),
  severity:   incidentSeverityEnum("severity").notNull().default("minor"),
  status:     incidentStatusEnum("status").notNull().default("investigating"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolved_at:timestamp("resolved_at", { withTimezone: true }),
});

export const incident_updates = pgTable("incident_updates", {
  id:          serial("id").primaryKey(),
  incident_id: serial("incident_id").notNull().references(() => incidents.id, { onDelete: "cascade" }),
  message:     text("message").notNull(),
  created_at:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type IncidentRow       = typeof incidents.$inferSelect;
export type IncidentUpdateRow = typeof incident_updates.$inferSelect;
