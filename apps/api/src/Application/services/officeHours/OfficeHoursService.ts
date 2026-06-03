import type { OfficeHoursRepository, SlotDto, BookingDto } from "../../../Infrastructure/repositories/officeHours/OfficeHoursRepository";
import type { Result } from "../../../shared/result";

export class OfficeHoursService {
  constructor(private readonly repo: OfficeHoursRepository) {}

  createSlot(
    assistantId: number,
    data: {
      subjectId?: number | null;
      startsAt: Date;
      endsAt: Date;
      location?: string;
      maxBookings?: number;
      notes?: string;
    },
  ): Promise<Result<SlotDto>> {
    return this.repo.createSlot({ assistantId, ...data });
  }

  listByAssistant(assistantId: number, upcoming: boolean): Promise<Result<SlotDto[]>> {
    return this.repo.findSlotsByAssistant(assistantId, upcoming);
  }

  listBySubject(subjectId: number): Promise<Result<SlotDto[]>> {
    return this.repo.findSlotsBySubject(subjectId);
  }

  deleteSlot(assistantId: number, id: number): Promise<Result<boolean>> {
    return this.repo.deleteSlot(id, assistantId);
  }

  book(studentId: number, slotId: number, note: string): Promise<Result<BookingDto>> {
    return this.repo.book(studentId, slotId, note);
  }

  cancelBooking(studentId: number, slotId: number): Promise<Result<void>> {
    return this.repo.cancelBooking(studentId, slotId);
  }

  getSlotBookings(assistantId: number, slotId: number): Promise<Result<BookingDto[]>> {
    return this.repo.findBookingsForSlot(slotId, assistantId);
  }

  getStudentBookings(studentId: number): Promise<Result<BookingDto[]>> {
    return this.repo.findBookingsForStudent(studentId);
  }
}
