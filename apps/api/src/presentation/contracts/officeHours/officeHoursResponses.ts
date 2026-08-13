import { z } from "zod";

/** Mirrors `Domain/dto/officeHours/OfficeHoursDto.ts`'s `SlotDto` (wire shape: `Date` fields serialize to ISO strings). */
export const slotSchema = z.object({
  id: z.number().int(),
  assistantId: z.number().int(),
  subjectId: z.number().int().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  location: z.string(),
  maxBookings: z.number().int(),
  isActive: z.boolean(),
  notes: z.string(),
  createdAt: z.string(),
  bookingCount: z.number().int(),
});

export const slotListSchema = z.array(slotSchema);

/** Mirrors `Domain/dto/officeHours/OfficeHoursDto.ts`'s `BookingDto`. */
export const bookingSchema = z.object({
  id: z.number().int(),
  slotId: z.number().int(),
  studentId: z.number().int(),
  status: z.string(),
  note: z.string(),
  bookedAt: z.string(),
  cancelledAt: z.string().nullable(),
  smer: z.string().nullable(),
  indexNumber: z.number().int().nullable(),
  enrollmentYear: z.number().int().nullable(),
});

export const bookingListSchema = z.array(bookingSchema);

/** Mirrors the legacy handler's `{ message: "..." }` bodies for delete-slot/cancel-booking. */
export const messageResultSchema = z.object({
  message: z.string(),
});
