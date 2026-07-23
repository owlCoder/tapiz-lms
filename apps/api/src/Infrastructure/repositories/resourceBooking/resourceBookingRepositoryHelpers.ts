import { and, asc, eq, gt, inArray, lt, ne } from "drizzle-orm";
import type { Db } from "../../db/index";
import { resourceBookingEquipment, resourceBookings, resources, roomEquipment, rooms } from "../../db/schema";
import type {
  BookingEquipmentDto,
  BookingType,
  ResourceBookingDto,
  ResourceDto,
  RoomDto,
  RoomEquipmentDto,
  RoomType,
} from "../../../Domain/dto/resourceBooking/ResourceBookingDto";

export function toRoomDto(row: typeof rooms.$inferSelect): RoomDto {
  return {
    id: row.id,
    facultyId: row.facultyId,
    name: row.name,
    roomType: row.roomType as RoomType,
    capacity: row.capacity,
    description: row.description,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export function toRoomEquipmentDto(row: typeof roomEquipment.$inferSelect): RoomEquipmentDto {
  return {
    id: row.id,
    roomId: row.roomId,
    name: row.name,
    quantity: row.quantity,
    note: row.note,
  };
}

export function toResourceDto(row: typeof resources.$inferSelect): ResourceDto {
  return {
    id: row.id,
    facultyId: row.facultyId,
    name: row.name,
    equipmentType: row.equipmentType,
    capacity: row.capacity,
    description: row.description,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

/** `extraEquipment` is loaded separately (see `loadExtraEquipmentForBookings`) and merged in by the caller. */
export function toBookingDto(row: typeof resourceBookings.$inferSelect, extraEquipment: BookingEquipmentDto[] = []): ResourceBookingDto {
  return {
    id: row.id,
    roomId: row.roomId,
    resourceId: row.resourceId,
    bookedByUserId: row.bookedByUserId,
    bookedByRole: row.bookedByRole as ResourceBookingDto["bookedByRole"],
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status as ResourceBookingDto["status"],
    bookingType: row.bookingType as BookingType,
    purpose: row.purpose,
    candidateName: row.candidateName,
    mentorName: row.mentorName,
    thesisTitle: row.thesisTitle,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    departmentId: row.departmentId,
    chairId: row.chairId,
    studyProgramId: row.studyProgramId,
    contactEmail: row.contactEmail,
    extraEquipment,
    createdAt: row.createdAt,
    cancelledAt: row.cancelledAt,
    decidedAt: row.decidedAt,
  };
}

/** Loads extra-equipment rows for a single booking (used right after insert/update on that one row). */
export async function loadExtraEquipmentForBooking(db: Db, bookingId: number): Promise<BookingEquipmentDto[]> {
  const rows = await db
    .select()
    .from(resourceBookingEquipment)
    .where(eq(resourceBookingEquipment.bookingId, bookingId));
  return rows.map((r) => ({ resourceId: r.resourceId, quantity: r.quantity }));
}

/** Batch-loads extra-equipment for a list of bookings, keyed by bookingId (avoids N+1 on list endpoints). */
export async function loadExtraEquipmentForBookings(db: Db, bookingIds: number[]): Promise<Map<number, BookingEquipmentDto[]>> {
  const map = new Map<number, BookingEquipmentDto[]>();
  if (bookingIds.length === 0) return map;
  const rows = await db
    .select()
    .from(resourceBookingEquipment)
    .where(inArray(resourceBookingEquipment.bookingId, bookingIds));
  for (const r of rows) {
    const list = map.get(r.bookingId) ?? [];
    list.push({ resourceId: r.resourceId, quantity: r.quantity });
    map.set(r.bookingId, list);
  }
  return map;
}

/** Builds the `roomId` / `resourceId` where-conditions for a primary-target scoped query. */
export function targetConditions(target: { roomId?: number; resourceId?: number }) {
  if (target.roomId != null) return [eq(resourceBookings.roomId, target.roomId)];
  if (target.resourceId != null) return [eq(resourceBookings.resourceId, target.resourceId)];
  throw new Error("targetConditions requires roomId or resourceId");
}

/**
 * Real interval-overlap check for a single exclusive-use primary target (room or standalone
 * equipment resource): two [start, end) ranges overlap iff each starts before the other ends.
 * Only "confirmed" bookings of the SAME target are considered — cancelled bookings never conflict.
 * `excludeBookingId` lets a future reschedule flow re-check without colliding with itself.
 */
export async function loadOverlappingBookings(
  db: Db,
  target: { roomId?: number; resourceId?: number },
  startTime: Date,
  endTime: Date,
  excludeBookingId?: number,
): Promise<ResourceBookingDto[]> {
  const conditions = [
    ...targetConditions(target),
    eq(resourceBookings.status, "confirmed"),
    lt(resourceBookings.startTime, endTime),
    gt(resourceBookings.endTime, startTime),
  ];
  if (excludeBookingId != null) conditions.push(ne(resourceBookings.id, excludeBookingId));

  const rows = await db
    .select()
    .from(resourceBookings)
    .where(and(...conditions));
  return rows.map((r) => toBookingDto(r));
}

export async function loadRoomsByFaculty(db: Db, facultyId: number): Promise<RoomDto[]> {
  const rows = await db
    .select()
    .from(rooms)
    .where(eq(rooms.facultyId, facultyId))
    .orderBy(asc(rooms.name));
  return rows.map(toRoomDto);
}

export async function loadResourcesByFaculty(db: Db, facultyId: number): Promise<ResourceDto[]> {
  const rows = await db
    .select()
    .from(resources)
    .where(eq(resources.facultyId, facultyId))
    .orderBy(asc(resources.name));
  return rows.map(toResourceDto);
}
