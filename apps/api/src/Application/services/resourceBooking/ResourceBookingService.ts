import type { ResourceBookingDto, ResourceDto, RoomDto, RoomEquipmentDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  BookingOrgContext,
  IResourceBookingRepository,
  ResourceInput,
  ResourceUpdate,
  RoomEquipmentInput,
  RoomEquipmentUpdate,
  RoomInput,
  RoomUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type {
  CreateManagedBookingInput,
  IResourceBookingService,
  RequestBookingInput,
} from "../../../Domain/services/resourceBooking/IResourceBookingService";
import { Err, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { ResourceBookingMailClient } from "./ResourceBookingMailClient";

export class ResourceBookingService implements IResourceBookingService {
  constructor(
    private readonly repo: IResourceBookingRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly mailClient: ResourceBookingMailClient,
    private readonly logger: ILogger,
  ) {}

  // ── Rooms ──────────────────────────────────────────────────────────────────

  createRoom(facultyId: number, data: Omit<RoomInput, "facultyId">): Promise<Result<RoomDto>> {
    return this.repo.createRoom({ facultyId, ...data });
  }

  listRooms(facultyId: number): Promise<Result<RoomDto[]>> {
    return this.repo.findRoomsByFaculty(facultyId);
  }

  updateRoom(facultyId: number, id: number, data: RoomUpdate): Promise<Result<RoomDto>> {
    return this.repo.updateRoom(id, facultyId, data);
  }

  deleteRoom(facultyId: number, id: number): Promise<Result<boolean>> {
    return this.repo.deleteRoom(id, facultyId);
  }

  private async assertRoomInFaculty(roomId: number, facultyId: number): Promise<Result<RoomDto>> {
    const roomResult = await this.repo.findRoomById(roomId);
    if (!roomResult.ok) return roomResult;
    if (roomResult.value.facultyId !== facultyId) return ErrCode(MessageCode.ROOM_NOT_FOUND);
    return roomResult;
  }

  async listRoomEquipment(facultyId: number, roomId: number): Promise<Result<RoomEquipmentDto[]>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    return this.repo.listRoomEquipment(roomId);
  }

  async addRoomEquipment(facultyId: number, roomId: number, data: Omit<RoomEquipmentInput, "roomId">): Promise<Result<RoomEquipmentDto>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    return this.repo.addRoomEquipment({ roomId, ...data });
  }

  async updateRoomEquipment(facultyId: number, roomId: number, itemId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    return this.repo.updateRoomEquipment(itemId, roomId, data);
  }

  async removeRoomEquipment(facultyId: number, roomId: number, itemId: number): Promise<Result<boolean>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    return this.repo.removeRoomEquipment(itemId, roomId);
  }

  // ── Standalone-bookable equipment ───────────────────────────────────────────

  createResource(facultyId: number, data: Omit<ResourceInput, "facultyId">): Promise<Result<ResourceDto>> {
    return this.repo.createResource({ facultyId, ...data });
  }

  listResources(facultyId: number): Promise<Result<ResourceDto[]>> {
    return this.repo.findResourcesByFaculty(facultyId);
  }

  updateResource(facultyId: number, id: number, data: ResourceUpdate): Promise<Result<ResourceDto>> {
    return this.repo.updateResource(id, facultyId, data);
  }

  deleteResource(facultyId: number, id: number): Promise<Result<boolean>> {
    return this.repo.deleteResource(id, facultyId);
  }

  async listRoomsForBooking(facultyId: number): Promise<Result<RoomDto[]>> {
    const result = await this.repo.findRoomsByFaculty(facultyId);
    if (!result.ok) return result;
    return { ok: true, value: result.value.filter((r) => r.isActive) };
  }

  async listResourcesForBooking(facultyId: number): Promise<Result<ResourceDto[]>> {
    const result = await this.repo.findResourcesByFaculty(facultyId);
    if (!result.ok) return result;
    return { ok: true, value: result.value.filter((r) => r.isActive) };
  }

  private async assertResourceInFaculty(resourceId: number, facultyId: number): Promise<Result<ResourceDto>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!resourceResult.value.isActive) return ErrCode(MessageCode.RESOURCE_NOT_ACTIVE);
    return resourceResult;
  }

  /** Validates the exactly-one-of-{room,resource} invariant and faculty ownership/active state of the primary target. */
  private async assertTargetInFaculty(data: { roomId?: number; resourceId?: number }, facultyId: number): Promise<Result<{ roomId: number | null; resourceId: number | null }>> {
    const hasRoom = data.roomId != null;
    const hasResource = data.resourceId != null;
    if (hasRoom === hasResource) return ErrCode(MessageCode.RESOURCE_BOOKING_INVALID_TARGET);

    if (hasRoom) {
      const roomResult = await this.repo.findRoomById(data.roomId!);
      if (!roomResult.ok) return roomResult;
      if (roomResult.value.facultyId !== facultyId) return ErrCode(MessageCode.ROOM_NOT_FOUND);
      if (!roomResult.value.isActive) return ErrCode(MessageCode.ROOM_NOT_ACTIVE);
      return { ok: true, value: { roomId: data.roomId!, resourceId: null } };
    }

    const resourceResult = await this.assertResourceInFaculty(data.resourceId!, facultyId);
    if (!resourceResult.ok) return resourceResult;
    return { ok: true, value: { roomId: null, resourceId: data.resourceId! } };
  }

  private defenseFieldsMissing(bookingType: string | undefined, fields: { candidateName?: string; mentorName?: string; thesisTitle?: string }): boolean {
    if (bookingType !== "defense") return false;
    return !fields.candidateName?.trim() || !fields.mentorName?.trim() || !fields.thesisTitle?.trim();
  }

  /**
   * Extra portable equipment is only ever offered to the caller pre-scoped to their own faculty
   * (`listResourcesForBooking`), but the API itself must not trust that — a crafted request could
   * attach another faculty's resourceId (FK only checks existence, not tenancy). Validates every
   * entry the same way the primary target is validated.
   */
  private async assertExtraEquipmentInFaculty(extraEquipment: { resourceId: number; quantity: number }[] | undefined, facultyId: number): Promise<Result<void>> {
    if (!extraEquipment || extraEquipment.length === 0) return { ok: true, value: undefined };
    // One faculty-scoped read instead of a `findResourceById` per attached item, on a user-facing
    // write path. Same two checks as `assertResourceInFaculty`: in-faculty, and active.
    const facultyResources = await this.repo.findResourcesByFaculty(facultyId);
    if (!facultyResources.ok) return facultyResources;
    const byId = new Map(facultyResources.value.map((r) => [r.id, r]));
    for (const item of extraEquipment) {
      const resource = byId.get(item.resourceId);
      if (!resource) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      if (!resource.isActive) return ErrCode(MessageCode.RESOURCE_NOT_ACTIVE);
    }
    return { ok: true, value: undefined };
  }

  async createManagedBooking(facultyId: number, data: CreateManagedBookingInput): Promise<Result<ResourceBookingDto>> {
    if (data.startTime < new Date()) return ErrCode(MessageCode.RESOURCE_BOOKING_ALREADY_PAST);

    const targetResult = await this.assertTargetInFaculty(data, facultyId);
    if (!targetResult.ok) return targetResult;

    if (this.defenseFieldsMissing(data.bookingType, data)) return ErrCode(MessageCode.RESOURCE_BOOKING_DEFENSE_FIELDS_REQUIRED);

    const extraEquipmentResult = await this.assertExtraEquipmentInFaculty(targetResult.value.roomId != null ? data.extraEquipment : undefined, facultyId);
    if (!extraEquipmentResult.ok) return extraEquipmentResult;

    const isGuest = Boolean(data.guestName || data.guestEmail);
    if (isGuest && (!data.guestName?.trim() || !data.guestEmail?.trim())) {
      return ErrCode(MessageCode.RESOURCE_BOOKING_GUEST_INCOMPLETE);
    }

    let bookedForAssistant: { id: number; email: string; departmentId: number | null; chairId: number | null } | null = null;
    if (data.bookedForAssistantId != null) {
      const assistantResult = await this.assistantRepo.findById(data.bookedForAssistantId);
      if (!assistantResult.ok) return assistantResult;
      if (assistantResult.value.facultyId !== facultyId) return ErrCode(MessageCode.ASSISTANT_NOT_FOUND);
      bookedForAssistant = assistantResult.value;
    }

    return this.repo.createConfirmedBooking({
      roomId: targetResult.value.roomId,
      resourceId: targetResult.value.resourceId,
      bookedByUserId: bookedForAssistant?.id ?? null,
      bookedByRole: "faculty_manager",
      startTime: data.startTime,
      endTime: data.endTime,
      bookingType: data.bookingType ?? "lecture",
      purpose: data.purpose,
      candidateName: data.candidateName,
      mentorName: data.mentorName,
      thesisTitle: data.thesisTitle,
      status: "confirmed",
      guestName: isGuest ? data.guestName!.trim() : null,
      guestEmail: isGuest ? data.guestEmail!.trim() : null,
      departmentId: data.departmentId ?? bookedForAssistant?.departmentId ?? null,
      chairId: data.chairId ?? bookedForAssistant?.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
      contactEmail: isGuest ? data.guestEmail!.trim() : (bookedForAssistant?.email ?? ""),
      extraEquipment: targetResult.value.roomId != null ? data.extraEquipment : undefined,
    });
  }

  async requestBooking(userId: number, facultyId: number, data: RequestBookingInput): Promise<Result<ResourceBookingDto>> {
    if (data.startTime < new Date()) return ErrCode(MessageCode.RESOURCE_BOOKING_ALREADY_PAST);

    const targetResult = await this.assertTargetInFaculty(data, facultyId);
    if (!targetResult.ok) return targetResult;

    if (this.defenseFieldsMissing(data.bookingType, data)) return ErrCode(MessageCode.RESOURCE_BOOKING_DEFENSE_FIELDS_REQUIRED);

    const extraEquipmentResult = await this.assertExtraEquipmentInFaculty(targetResult.value.roomId != null ? data.extraEquipment : undefined, facultyId);
    if (!extraEquipmentResult.ok) return extraEquipmentResult;

    const assistantResult = await this.assistantRepo.findById(userId);
    if (!assistantResult.ok) return assistantResult;
    const assistant = assistantResult.value;

    const orgContext: BookingOrgContext = {
      departmentId: data.departmentId ?? assistant.departmentId ?? null,
      chairId: data.chairId ?? assistant.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
    };

    return this.repo.createPendingBooking({
      roomId: targetResult.value.roomId,
      resourceId: targetResult.value.resourceId,
      bookedByUserId: userId,
      bookedByRole: "assistant",
      startTime: data.startTime,
      endTime: data.endTime,
      bookingType: data.bookingType ?? "lecture",
      purpose: data.purpose,
      candidateName: data.candidateName,
      mentorName: data.mentorName,
      thesisTitle: data.thesisTitle,
      status: "pending",
      ...orgContext,
      contactEmail: assistant.email,
      extraEquipment: targetResult.value.roomId != null ? data.extraEquipment : undefined,
    });
  }

  /** Resolves and validates the booking's primary target (room xor resource) against the FM's faculty. */
  private async assertBookingTargetInFaculty(booking: ResourceBookingDto, facultyId: number): Promise<Result<void>> {
    if (booking.roomId != null) {
      const roomResult = await this.assertRoomInFaculty(booking.roomId, facultyId);
      if (!roomResult.ok) return roomResult;
      return { ok: true, value: undefined };
    }
    const resourceResult = await this.repo.findResourceById(booking.resourceId!);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    return { ok: true, value: undefined };
  }

  private bookingTargetLabel(booking: ResourceBookingDto): string {
    return booking.roomId != null ? `#${booking.roomId}` : `#${booking.resourceId}`;
  }

  async approveBooking(facultyId: number, bookingId: number, orgContext?: BookingOrgContext): Promise<Result<ResourceBookingDto>> {
    const bookingResult = await this.repo.findBookingById(bookingId);
    if (!bookingResult.ok) return bookingResult;

    const targetResult = await this.assertBookingTargetInFaculty(bookingResult.value, facultyId);
    if (!targetResult.ok) return Err(targetResult.error, targetResult.statusCode);

    const result = await this.repo.approveBooking(bookingId, orgContext ?? {});
    if (!result.ok) return result;

    // Best-effort: launched before the response returns, awaited so it completes within this
    // invocation (Vercel freezes the function right after the handler returns). A mail failure
    // must not fail the approval itself.
    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "approved", this.bookingTargetLabel(result.value), result.value.startTime, result.value.endTime)
        .catch((err) => this.logger.error("Failed to send resource booking approval notice", { err }));
    }

    return result;
  }

  async rejectBooking(facultyId: number, bookingId: number): Promise<Result<ResourceBookingDto>> {
    const bookingResult = await this.repo.findBookingById(bookingId);
    if (!bookingResult.ok) return bookingResult;

    const targetResult = await this.assertBookingTargetInFaculty(bookingResult.value, facultyId);
    if (!targetResult.ok) return Err(targetResult.error, targetResult.statusCode);

    const result = await this.repo.rejectBooking(bookingId);
    if (!result.ok) return result;

    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "rejected", this.bookingTargetLabel(result.value), result.value.startTime, result.value.endTime)
        .catch((err) => this.logger.error("Failed to send resource booking rejection notice", { err }));
    }

    return result;
  }

  async cancelBooking(
    userId: number,
    role: "assistant" | "faculty_manager",
    facultyId: number,
    bookingId: number,
  ): Promise<Result<void>> {
    const bookingResult = await this.repo.findBookingById(bookingId);
    if (!bookingResult.ok) return bookingResult;

    let result: Result<ResourceBookingDto>;
    if (role === "faculty_manager") {
      const targetResult = await this.assertBookingTargetInFaculty(bookingResult.value, facultyId);
      if (!targetResult.ok) return targetResult;
      result = await this.repo.cancelBookingAsManager(bookingId);
    } else {
      result = await this.repo.cancelBooking(bookingId, userId);
    }
    if (!result.ok) return result;

    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "cancelled", this.bookingTargetLabel(result.value), result.value.startTime, result.value.endTime)
        .catch((err) => this.logger.error("Failed to send resource booking cancellation notice", { err }));
    }

    return { ok: true, value: undefined };
  }

  async listBookingsForRoom(facultyId: number, roomId: number): Promise<Result<ResourceBookingDto[]>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    return this.repo.findBookingsForTarget({ roomId });
  }

  async listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    return this.repo.findBookingsForTarget({ resourceId });
  }

  /**
   * `tzOffsetMinutes` follows `Date.getTimezoneOffset()` convention (minutes to ADD to local
   * time to get UTC). Defaults to 0 (UTC) for backward compatibility with callers that don't
   * send it. Without this, a bare `date` string was always interpreted as a UTC calendar day,
   * silently misattributing bookings near local midnight for any non-UTC faculty.
   */
  private dayRange(date: string, tzOffsetMinutes = 0): { dayStart: Date; dayEnd: Date } {
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    dayStart.setUTCMinutes(dayStart.getUTCMinutes() + tzOffsetMinutes);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
    return { dayStart, dayEnd };
  }

  async listBookingsForRoomOnDate(facultyId: number, roomId: number, date: string, tzOffsetMinutes?: number): Promise<Result<ResourceBookingDto[]>> {
    const roomResult = await this.assertRoomInFaculty(roomId, facultyId);
    if (!roomResult.ok) return roomResult;
    const { dayStart, dayEnd } = this.dayRange(date, tzOffsetMinutes);
    return this.repo.findBookingsForTargetOnDate({ roomId }, dayStart, dayEnd);
  }

  async listBookingsForResourceOnDate(facultyId: number, resourceId: number, date: string, tzOffsetMinutes?: number): Promise<Result<ResourceBookingDto[]>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    const { dayStart, dayEnd } = this.dayRange(date, tzOffsetMinutes);
    return this.repo.findBookingsForTargetOnDate({ resourceId }, dayStart, dayEnd);
  }

  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>> {
    return this.repo.findBookingsForUser(userId);
  }

  listPendingBookings(facultyId: number): Promise<Result<ResourceBookingDto[]>> {
    return this.repo.findPendingBookingsForFaculty(facultyId);
  }
}
