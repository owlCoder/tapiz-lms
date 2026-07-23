import {
  pgTable, serial, integer, varchar, boolean, text, timestamp, index,
} from "drizzle-orm/pg-core";
import { faculties } from "./institution.schema";

/** Bookable physical inventory item owned by a faculty (room / equipment / lab). */
export const resources = pgTable("resources", {
  id:         serial("id").primaryKey(),
  facultyId:  integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  type:       varchar("type", { length: 20 }).notNull().default("room"), // room | equipment | lab
  capacity:   integer("capacity"),
  description: text("description").notNull().default(""),
  isActive:   boolean("is_active").notNull().default(true),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_resources_faculty").on(t.facultyId),
  index("idx_resources_faculty_active").on(t.facultyId, t.isActive),
]);

export const resourceBookings = pgTable("resource_bookings", {
  id:            serial("id").primaryKey(),
  resourceId:    integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  bookedByUserId: integer("booked_by_user_id").notNull(),
  bookedByRole:  varchar("booked_by_role", { length: 20 }).notNull(), // assistant | faculty_manager
  startTime:     timestamp("start_time", { withTimezone: true }).notNull(),
  endTime:       timestamp("end_time", { withTimezone: true }).notNull(),
  status:        varchar("status", { length: 20 }).notNull().default("confirmed"), // confirmed | cancelled
  purpose:       text("purpose").notNull().default(""),
  createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  cancelledAt:   timestamp("cancelled_at", { withTimezone: true }),
}, (t) => [
  index("idx_rb_resource").on(t.resourceId),
  index("idx_rb_resource_status_time").on(t.resourceId, t.status, t.startTime),
  index("idx_rb_booked_by").on(t.bookedByUserId, t.bookedByRole),
]);

export type ResourceRow        = typeof resources.$inferSelect;
export type ResourceBookingRow = typeof resourceBookings.$inferSelect;
