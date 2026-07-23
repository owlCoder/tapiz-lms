import { z } from "zod";

/** Mirrors `Domain/dto/resourceBooking/ResourceBookingDto.ts`'s `ResourceDto` (wire shape: `Date` fields serialize to ISO strings). */
export const resourceSchema = z.object({
  id: z.number().int(),
  facultyId: z.number().int(),
  name: z.string(),
  type: z.enum(["room", "equipment", "lab"]),
  capacity: z.number().int().nullable(),
  description: z.string(),
  isActive: z.boolean(),
  createdAt: z.string(),
});

export const resourceListSchema = z.array(resourceSchema);

/** Mirrors `Domain/dto/resourceBooking/ResourceBookingDto.ts`'s `ResourceBookingDto`. */
export const resourceBookingSchema = z.object({
  id: z.number().int(),
  resourceId: z.number().int(),
  bookedByUserId: z.number().int().nullable(),
  bookedByRole: z.enum(["assistant", "faculty_manager"]),
  startTime: z.string(),
  endTime: z.string(),
  status: z.enum(["pending", "confirmed", "rejected", "cancelled"]),
  purpose: z.string(),
  guestName: z.string().nullable(),
  guestEmail: z.string().nullable(),
  departmentId: z.number().int().nullable(),
  chairId: z.number().int().nullable(),
  studyProgramId: z.number().int().nullable(),
  contactEmail: z.string(),
  createdAt: z.string(),
  cancelledAt: z.string().nullable(),
  decidedAt: z.string().nullable(),
});

export const resourceBookingListSchema = z.array(resourceBookingSchema);

export const messageResultSchema = z.object({
  message: z.string(),
});
