import type { BookingDto, SlotDto } from "../../dto/officeHours/OfficeHoursDto";
import type { OfficeHoursSlotUpdate } from "../../repositories/officeHours/IOfficeHoursRepository";
import type { Result } from "../../../shared/result";

export interface IOfficeHoursService {
  createSlot(assistantId: number, data: OfficeHoursSlotUpdate): Promise<Result<SlotDto>>;
  listByAssistant(assistantId: number, upcoming: boolean): Promise<Result<SlotDto[]>>;
  listBySubject(subjectId: number): Promise<Result<SlotDto[]>>;
  listBySubjectForStudent(studentId: number, subjectId: number): Promise<Result<SlotDto[]>>;
  updateSlot(assistantId: number, id: number, data: OfficeHoursSlotUpdate): Promise<Result<SlotDto>>;
  deleteSlot(assistantId: number, id: number): Promise<Result<boolean>>;
  book(studentId: number, slotId: number, note: string): Promise<Result<BookingDto>>;
  cancelBooking(studentId: number, slotId: number): Promise<Result<void>>;
  getSlotBookings(assistantId: number, slotId: number): Promise<Result<BookingDto[]>>;
  getStudentBookings(studentId: number): Promise<Result<BookingDto[]>>;
}
