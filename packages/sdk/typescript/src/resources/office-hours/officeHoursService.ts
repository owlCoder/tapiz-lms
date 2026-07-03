import { officeHoursApi } from "../../client/generatedApi";

export interface SlotDto {
  id:           number;
  assistantId:  number;
  /** Nullable only for slots created before the subject became required (2026-07). */
  subjectId:    number | null;
  startsAt:     string;
  endsAt:       string;
  location:     string;
  maxBookings:  number;
  isActive:     boolean;
  notes:        string;
  createdAt:    string;
  bookingCount: number;
}

export interface BookingDto {
  id:          number;
  slotId:      number;
  studentId:   number;
  status:      string;
  note:        string;
  bookedAt:    string;
  cancelledAt: string | null;
  smer:        string | null;
  indexNumber: number | null;
  enrollmentYear: number | null;
}

/**
 * Delegates to the generated `OfficeHoursApi` client (`client/generatedApi.ts`) — RouteContract
 * Phase 7, see `apps/api/MIGRATIONPLAN.md`. Methods return the raw `AxiosResponse` promise
 * (not unwrapped) because existing `apps/web` consumers call `.then(r => r.data)` themselves;
 * public method names/signatures are unchanged so those consumers need no changes.
 */
export const officeHoursService = {
  createSlot: (data: {
    subjectId:    number;
    startsAt:     string;
    endsAt:       string;
    location?:    string;
    maxBookings?: number;
    notes?:       string;
  }) =>
    officeHoursApi.officeHoursCreateSlot({
      ...data,
      location: data.location ?? "",
      maxBookings: data.maxBookings ?? 1,
      notes: data.notes ?? "",
    }),

  listSlots: (upcoming = true) => officeHoursApi.officeHoursListSlots(upcoming ? "true" : "false"),

  updateSlot: (
    slotId: number,
    data: {
      subjectId: number;
      startsAt: string;
      endsAt: string;
      location?: string;
      maxBookings?: number;
      notes?: string;
    },
  ) =>
    officeHoursApi.officeHoursUpdateSlot(slotId, {
      ...data,
      location: data.location ?? "",
      maxBookings: data.maxBookings ?? 1,
      notes: data.notes ?? "",
    }),

  deleteSlot: (slotId: number) => officeHoursApi.officeHoursDeleteSlot(slotId),

  getSlotBookings: (slotId: number) => officeHoursApi.officeHoursSlotBookings(slotId),

  listBySubject: (subjectId: number) => officeHoursApi.officeHoursBySubject(subjectId),

  book: (slotId: number, note?: string) => officeHoursApi.officeHoursBookSlot(slotId, { note: note ?? "" }),

  cancelBooking: (slotId: number) => officeHoursApi.officeHoursCancelBooking(slotId),

  getMyBookings: () => officeHoursApi.officeHoursMyBookings(),
};
