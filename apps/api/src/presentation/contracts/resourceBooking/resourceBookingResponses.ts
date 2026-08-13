import { z } from "zod";

/** Mirrors `Domain/dto/resourceBooking/ResourceBookingDto.ts`'s `RoomDto` (wire shape: `Date` fields serialize to ISO strings). */
export const roomSchema = z.object({
  id: z.number().int(),
  facultyId: z.number().int(),
  name: z.string(),
  roomType: z.enum(["classroom", "lecture_hall", "lab", "office", "defense_hall"]),
  capacity: z.number().int().nullable(),
  description: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export const roomListSchema = z.array(roomSchema);

/** Mirrors `RoomEquipmentDto` — a room's fixed, non-bookable inventory item. */
export const roomEquipmentSchema = z.object({
  id: z.number().int(),
  roomId: z.number().int(),
  name: z.string(),
  quantity: z.number().int(),
  note: z.string(),
});

export const roomEquipmentListSchema = z.array(roomEquipmentSchema);

/** Mirrors `Domain/dto/resourceBooking/ResourceBookingDto.ts`'s `ResourceDto` (standalone-bookable equipment only). */
export const resourceSchema = z.object({
  id: z.number().int(),
  facultyId: z.number().int(),
  name: z.string(),
  equipmentType: z.string(),
  capacity: z.number().int().nullable(),
  description: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export const resourceListSchema = z.array(resourceSchema);

const bookingEquipmentSchema = z.object({
  resourceId: z.number().int(),
  quantity: z.number().int(),
});

/** Mirrors `Domain/dto/resourceBooking/ResourceBookingDto.ts`'s `ResourceBookingDto`. */
export const resourceBookingSchema = z.object({
  id: z.number().int(),
  roomId: z.number().int().nullable(),
  resourceId: z.number().int().nullable(),
  bookedByUserId: z.number().int().nullable(),
  bookedByRole: z.enum(["assistant", "faculty_manager"]),
  startTime: z.string(),
  endTime: z.string(),
  status: z.enum(["pending", "confirmed", "rejected", "cancelled"]),
  bookingType: z.enum(["lecture", "exercise", "meeting", "defense", "other"]),
  purpose: z.string(),
  candidateName: z.string().nullable(),
  mentorName: z.string().nullable(),
  thesisTitle: z.string().nullable(),
  guestName: z.string().nullable(),
  guestEmail: z.string().nullable(),
  departmentId: z.number().int().nullable(),
  chairId: z.number().int().nullable(),
  studyProgramId: z.number().int().nullable(),
  contactEmail: z.string(),
  extraEquipment: z.array(bookingEquipmentSchema),
  createdAt: z.string(),
  cancelledAt: z.string().nullable(),
  decidedAt: z.string().nullable(),
});

export const resourceBookingListSchema = z.array(resourceBookingSchema);

export const messageResultSchema = z.object({
  message: z.string(),
});
