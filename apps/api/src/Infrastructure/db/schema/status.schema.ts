import { pgTable, serial, varchar, text, timestamp, pgEnum, jsonb, integer, index } from "drizzle-orm/pg-core";

export const incidentSeverityEnum = pgEnum("incident_severity", ["minor", "major", "critical"]);
export const incidentStatusEnum   = pgEnum("incident_status",   ["investigating", "identified", "monitoring", "resolved"]);

export type IncidentTranslations = {
  en?: string;
  fr?: string;
  hu?: string;
  "sr-Cyrl"?: string;
};

export const incidents = pgTable("incidents", {
  id:           serial("id").primaryKey(),
  title:        varchar("title", { length: 200 }).notNull(),
  translations: jsonb("translations").$type<IncidentTranslations>(),
  severity:     incidentSeverityEnum("severity").notNull().default("minor"),
  status:       incidentStatusEnum("status").notNull().default("investigating"),
  created_at:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolved_at:  timestamp("resolved_at", { withTimezone: true }),
});

export const incident_updates = pgTable("incident_updates", {
  id:           serial("id").primaryKey(),
  incident_id:  integer("incident_id").notNull().references(() => incidents.id, { onDelete: "cascade" }),
  message:      text("message").notNull(),
  translations: jsonb("translations").$type<IncidentTranslations>(),
  created_at:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_incident_updates_incident").on(t.incident_id, t.created_at),
]);

export const uptime_checks = pgTable("uptime_checks", {
  id:              serial("id").primaryKey(),
  service_name:    varchar("service_name", { length: 100 }).notNull(),
  status:          varchar("status", { length: 20 }).notNull(),
  response_time_ms: integer("response_time_ms"),
  checked_at:      timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_uptime_checks_checked_service").on(t.checked_at, t.service_name),
]);

export type IncidentRow       = typeof incidents.$inferSelect;
export type IncidentUpdateRow = typeof incident_updates.$inferSelect;
export type UptimeCheckRow    = typeof uptime_checks.$inferSelect;
