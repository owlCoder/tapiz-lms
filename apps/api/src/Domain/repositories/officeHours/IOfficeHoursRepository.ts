import type { BookingDto, SlotDto } from "../../dto/officeHours/OfficeHoursDto";
import type { Result } from "../../../shared/result";

export interface OfficeHoursSlotInput {
  assistantId: number;
  subjectId?: number | null;
  startsAt: Date;
  endsAt: Date;
  location?: string;
  maxBookings?: number;
  notes?: string;
}

export interface OfficeHoursSlotUpdate {
  subjectId?: number | null;
  startsAt: Date;
  endsAt: Date;
  location?: string;
  maxBookings?: number;
  notes?: string;
}

export interface IOfficeHoursRepository {
  createSlot(data: OfficeHoursSlotInput): Promise<Result<SlotDto>>;
  findSlotsByAssistant(assistantId: number, upcoming?: boolean): Promise<Result<SlotDto[]>>;
  findSlotsBySubject(subjectId: number): Promise<Result<SlotDto[]>>;
  isStudentEnrolledInSubject(studentId: number, subjectId: number): Promise<Result<boolean>>;
  updateSlot(id: number, assistantId: number, data: OfficeHoursSlotUpdate): Promise<Result<SlotDto>>;
  deleteSlot(id: number, assistantId: number): Promise<Result<boolean>>;
  book(studentId: number, slotId: number, note: string): Promise<Result<BookingDto>>;
  cancelBooking(studentId: number, slotId: number): Promise<Result<void>>;
  findBookingsForSlot(slotId: number, assistantId: number): Promise<Result<BookingDto[]>>;
  findBookingsForStudent(studentId: number): Promise<Result<BookingDto[]>>;
}
