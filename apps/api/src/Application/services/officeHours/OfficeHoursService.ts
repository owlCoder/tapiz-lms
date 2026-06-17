import type { BookingDto, SlotDto } from "../../../Domain/dto/officeHours/OfficeHoursDto";
import type { IOfficeHoursRepository, OfficeHoursSlotUpdate } from "../../../Domain/repositories/officeHours/IOfficeHoursRepository";
import type { IOfficeHoursService } from "../../../Domain/services/officeHours/IOfficeHoursService";
import { ErrCode } from "../../../shared/result";
import type { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class OfficeHoursService implements IOfficeHoursService {
  constructor(private readonly repo: IOfficeHoursRepository) {}

  createSlot(
    assistantId: number,
    data: Omit<OfficeHoursSlotUpdate, "assistantId">,
  ): Promise<Result<SlotDto>> {
    return this.repo.createSlot({ assistantId, ...data });
  }

  listByAssistant(assistantId: number, upcoming: boolean): Promise<Result<SlotDto[]>> {
    return this.repo.findSlotsByAssistant(assistantId, upcoming);
  }

  listBySubject(subjectId: number): Promise<Result<SlotDto[]>> {
    return this.repo.findSlotsBySubject(subjectId);
  }

  async listBySubjectForStudent(studentId: number, subjectId: number): Promise<Result<SlotDto[]>> {
    const enrolledResult = await this.repo.isStudentEnrolledInSubject(studentId, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    if (!enrolledResult.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.repo.findSlotsBySubject(subjectId);
  }

  updateSlot(
    assistantId: number,
    id: number,
    data: OfficeHoursSlotUpdate,
  ): Promise<Result<SlotDto>> {
    return this.repo.updateSlot(id, assistantId, data);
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
