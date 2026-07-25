import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import type { DemoTranslator } from "./demoTranslator";

const SLOTS: { daysAhead: number; startHour: number; durationHours: number; locationKey: string; notesKey: string; maxBookings: number; bookingCount: number }[] = [
  { daysAhead: 1, startHour: 10, durationHours: 2, locationKey: "ohCabinet", notesKey: "ohLabReports", maxBookings: 6, bookingCount: 4 },
  { daysAhead: 3, startHour: 13, durationHours: 1, locationKey: "ohCabinet", notesKey: "ohExamPrep", maxBookings: 4, bookingCount: 4 },
  { daysAhead: 5, startHour: 9, durationHours: 2, locationKey: "ohOnline", notesKey: "ohOpen", maxBookings: 8, bookingCount: 2 },
];

function slotDate(daysAhead: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  return date;
}

export function buildMockOfficeHourSlots(t: DemoTranslator): SlotDto[] {
  return SLOTS.map((slot, index) => ({
    id: index + 1,
    assistantId: 9,
    subjectId: 1,
    startsAt: slotDate(slot.daysAhead, slot.startHour).toISOString(),
    endsAt: slotDate(slot.daysAhead, slot.startHour + slot.durationHours).toISOString(),
    location: t(`demoLabels.${slot.locationKey}`),
    maxBookings: slot.maxBookings,
    isActive: true,
    notes: t(`demoLabels.${slot.notesKey}`),
    createdAt: new Date().toISOString(),
    bookingCount: slot.bookingCount,
  }));
}
