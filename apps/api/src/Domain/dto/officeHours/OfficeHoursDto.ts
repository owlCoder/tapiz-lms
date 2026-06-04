export interface SlotDto {
  id: number;
  assistantId: number;
  subjectId: number | null;
  startsAt: Date;
  endsAt: Date;
  location: string;
  maxBookings: number;
  isActive: boolean;
  notes: string;
  createdAt: Date;
  bookingCount: number;
}

export interface BookingDto {
  id: number;
  slotId: number;
  studentId: number;
  status: string;
  note: string;
  bookedAt: Date;
  cancelledAt: Date | null;
  smer: string | null;
  indexNumber: number | null;
  enrollmentYear: number | null;
}
