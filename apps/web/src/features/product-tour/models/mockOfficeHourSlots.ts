import type { SlotDto } from "@tapizlabs/sdk/office-hours";

const SLOTS: { daysAhead: number; startHour: number; durationHours: number; location: string; notes: string; maxBookings: number; bookingCount: number }[] = [
  { daysAhead: 1, startHour: 10, durationHours: 2, location: "Cabinet 214", notes: "Lab report questions", maxBookings: 6, bookingCount: 4 },
  { daysAhead: 3, startHour: 13, durationHours: 1, location: "Cabinet 214", notes: "Exam preparation", maxBookings: 4, bookingCount: 4 },
  { daysAhead: 5, startHour: 9, durationHours: 2, location: "Online - Tapiz Meet", notes: "Open consultations", maxBookings: 8, bookingCount: 2 },
];

function slotDate(daysAhead: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  return date;
}

export function buildMockOfficeHourSlots(): SlotDto[] {
  return SLOTS.map((slot, index) => ({
    id: index + 1,
    assistantId: 9,
    subjectId: 1,
    startsAt: slotDate(slot.daysAhead, slot.startHour).toISOString(),
    endsAt: slotDate(slot.daysAhead, slot.startHour + slot.durationHours).toISOString(),
    location: slot.location,
    maxBookings: slot.maxBookings,
    isActive: true,
    notes: slot.notes,
    createdAt: new Date().toISOString(),
    bookingCount: slot.bookingCount,
  }));
}
