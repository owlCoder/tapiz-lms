import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, longtext, datetime, index } from "drizzle-orm/mysql-core";
import { faculties } from "./institution.schema";

/**
 * Bookable spaces (učionica/amfiteatar/kabinet/lab/sala za odbranu). A room's fixed equipment
 * inventory (`room_equipment`) is descriptive info about the room, not separately bookable.
 */
export const rooms = mysqlTable("rooms", {
  id:         int("id").autoincrement().primaryKey(),
  facultyId:  int("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  // classroom (učionica) | lecture_hall (amfiteatar) | lab (laboratorija) | office (kabinet) | defense_hall (sala za odbranu)
  roomType:   varchar("room_type", { length: 20 }).notNull().default("classroom"),
  capacity:   int("capacity"),
  description: longtext("description").notNull().default(sql`('')`),
  isActive:   boolean("is_active").notNull().default(true),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_rooms_faculty").on(t.facultyId),
  index("idx_rooms_faculty_active").on(t.facultyId, t.isActive),
]);

/**
 * A room's fixed equipment inventory — purely descriptive ("room 215 has: a projector, an AC
 * remote"), NOT linked to the separately-bookable `resources` equipment catalog and not itself
 * independently reservable.
 */
export const roomEquipment = mysqlTable("room_equipment", {
  id:       int("id").autoincrement().primaryKey(),
  roomId:   int("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  name:     varchar("name", { length: 200 }).notNull(),
  quantity: int("quantity").notNull().default(1),
  note:     longtext("note").notNull().default(sql`('')`),
}, (t) => [
  index("idx_room_equipment_room").on(t.roomId),
]);

/** Standalone-bookable equipment only (VR headsets, portable camera, laptop cart) — rooms live in `rooms` now. */
export const resources = mysqlTable("resources", {
  id:         int("id").autoincrement().primaryKey(),
  facultyId:  int("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  // Free-longtext category for FM-side filtering (e.g. "VR", "camera", "AV") — no longer an enum
  // since rooms/labs moved to the `rooms` table; this table is equipment-only.
  equipmentType: varchar("equipment_type", { length: 50 }).notNull().default(""),
  capacity:   int("capacity"),
  description: longtext("description").notNull().default(sql`('')`),
  isActive:   boolean("is_active").notNull().default(true),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_resources_faculty").on(t.facultyId),
  index("idx_resources_faculty_active").on(t.facultyId, t.isActive),
]);

export const resourceBookings = mysqlTable("resource_bookings", {
  id:            int("id").autoincrement().primaryKey(),
  // Exactly one of roomId / resourceId is set (app-level invariant, enforced in the service —
  // see `ResourceBookingService.assertExactlyOneTarget`). roomId = booking a room (optionally
  // with extra portable equipment via `resourceBookingEquipment`); resourceId = booking a
  // standalone equipment item directly, same as before this table gained roomId.
  roomId:        int("room_id").references(() => rooms.id, { onDelete: "cascade" }),
  resourceId:    int("resource_id").references(() => resources.id, { onDelete: "cascade" }),
  // Null for guest bookings (FM types a free-longtext guest name/email instead of picking an assistant).
  bookedByUserId: int("booked_by_user_id"),
  bookedByRole:  varchar("booked_by_role", { length: 20 }).notNull(), // assistant | faculty_manager
  startTime:     datetime("start_time", { mode: "date", fsp: 6 }).notNull(),
  endTime:       datetime("end_time", { mode: "date", fsp: 6 }).notNull(),
  // pending: assistant-submitted, awaiting FM approval. confirmed: FM-created or FM-approved.
  // rejected: FM declined a pending request. cancelled: a confirmed booking was cancelled.
  status:        varchar("status", { length: 20 }).notNull().default("confirmed"),
  // lecture | exercise | meeting | defense | other. Defaults to "lecture" — the most common
  // reason a faculty books a room/resource, and the FM/assistant flows predate bookingType
  // entirely, so most bookings created before this field existed are effectively lectures.
  bookingType:   varchar("booking_type", { length: 20 }).notNull().default("lecture"),
  purpose:       longtext("purpose").notNull().default(sql`('')`),
  // Defense-only structured fields (bookingType = "defense"); null otherwise. Other booking
  // types keep using the free-longtext `purpose` field above.
  candidateName: varchar("candidate_name", { length: 200 }),
  mentorName:    varchar("mentor_name", { length: 200 }),
  thesisTitle:   varchar("thesis_title", { length: 300 }),
  // Guest booking fields (FM-only capability): set together, bookedByUserId stays null.
  guestName:     varchar("guest_name", { length: 200 }),
  guestEmail:    varchar("guest_email", { length: 150 }),
  // Org-context snapshot at request/approval time — not live FKs to a user's current assignment.
  departmentId:   int("department_id"),
  chairId:        int("chair_id"),
  studyProgramId: int("study_program_id"),
  // Resolvable contact for cancellation/rejection notices: assistant's account email or guestEmail,
  // stored directly at creation time to avoid an extra join on read paths (apps/api/CLAUDE.md).
  contactEmail:  varchar("contact_email", { length: 150 }).notNull(),
  createdAt:     datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  cancelledAt:   datetime("cancelled_at", { mode: "date", fsp: 6 }),
  decidedAt:     datetime("decided_at", { mode: "date", fsp: 6 }),
}, (t) => [
  index("idx_rb_resource").on(t.resourceId),
  index("idx_rb_resource_status_time").on(t.resourceId, t.status, t.startTime),
  index("idx_rb_room").on(t.roomId),
  index("idx_rb_room_status_time").on(t.roomId, t.status, t.startTime),
  index("idx_rb_booked_by").on(t.bookedByUserId, t.bookedByRole),
  index("idx_rb_status").on(t.status),
]);

/** Extra portable equipment requested alongside a room booking, on top of the room's fixed inventory. */
export const resourceBookingEquipment = mysqlTable("resource_booking_equipment", {
  id:         int("id").autoincrement().primaryKey(),
  bookingId:  int("booking_id").notNull().references(() => resourceBookings.id, { onDelete: "cascade" }),
  resourceId: int("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  quantity:   int("quantity").notNull().default(1),
}, (t) => [
  index("idx_rbe_booking").on(t.bookingId),
  index("idx_rbe_resource").on(t.resourceId),
]);

export type RoomRow                    = typeof rooms.$inferSelect;
export type RoomEquipmentRow           = typeof roomEquipment.$inferSelect;
export type ResourceRow                = typeof resources.$inferSelect;
export type ResourceBookingRow         = typeof resourceBookings.$inferSelect;
export type ResourceBookingEquipmentRow = typeof resourceBookingEquipment.$inferSelect;
