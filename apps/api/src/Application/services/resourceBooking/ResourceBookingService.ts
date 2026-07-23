import type { ResourceBookingDto, ResourceDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  BookingOrgContext,
  IResourceBookingRepository,
  ResourceInput,
  ResourceUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type {
  CreateManagedBookingInput,
  IResourceBookingService,
  RequestBookingInput,
} from "../../../Domain/services/resourceBooking/IResourceBookingService";
import { ErrCode, type Result } from "../../../shared/result";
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

  async createManagedBooking(facultyId: number, data: CreateManagedBookingInput): Promise<Result<ResourceBookingDto>> {
    if (data.startTime < new Date()) return ErrCode(MessageCode.RESOURCE_BOOKING_ALREADY_PAST);

    const resourceResult = await this.assertResourceInFaculty(data.resourceId, facultyId);
    if (!resourceResult.ok) return resourceResult;

    const isGuest = Boolean(data.guestName || data.guestEmail);
    if (isGuest && (!data.guestName?.trim() || !data.guestEmail?.trim())) {
      return ErrCode(MessageCode.RESOURCE_BOOKING_GUEST_INCOMPLETE);
    }

    return this.repo.createConfirmedBooking({
      resourceId: data.resourceId,
      bookedByUserId: null,
      bookedByRole: "faculty_manager",
      startTime: data.startTime,
      endTime: data.endTime,
      purpose: data.purpose,
      status: "confirmed",
      guestName: isGuest ? data.guestName!.trim() : null,
      guestEmail: isGuest ? data.guestEmail!.trim() : null,
      departmentId: data.departmentId ?? null,
      chairId: data.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
      contactEmail: isGuest ? data.guestEmail!.trim() : "",
    });
  }

  async requestBooking(userId: number, facultyId: number, data: RequestBookingInput): Promise<Result<ResourceBookingDto>> {
    if (data.startTime < new Date()) return ErrCode(MessageCode.RESOURCE_BOOKING_ALREADY_PAST);

    const resourceResult = await this.assertResourceInFaculty(data.resourceId, facultyId);
    if (!resourceResult.ok) return resourceResult;

    const assistantResult = await this.assistantRepo.findById(userId);
    if (!assistantResult.ok) return assistantResult;
    const assistant = assistantResult.value;

    const orgContext: BookingOrgContext = {
      departmentId: data.departmentId ?? assistant.departmentId ?? null,
      chairId: data.chairId ?? assistant.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
    };

    return this.repo.createPendingBooking({
      resourceId: data.resourceId,
      bookedByUserId: userId,
      bookedByRole: "assistant",
      startTime: data.startTime,
      endTime: data.endTime,
      purpose: data.purpose,
      status: "pending",
      ...orgContext,
      contactEmail: assistant.email,
    });
  }

  async approveBooking(facultyId: number, bookingId: number, orgContext?: BookingOrgContext): Promise<Result<ResourceBookingDto>> {
    const bookingResult = await this.repo.findBookingById(bookingId);
    if (!bookingResult.ok) return bookingResult;

    const resourceResult = await this.assertResourceInFaculty(bookingResult.value.resourceId, facultyId);
    if (!resourceResult.ok) return resourceResult;

    const result = await this.repo.approveBooking(bookingId, orgContext ?? {});
    if (!result.ok) return result;

    // Best-effort: launched before the response returns, awaited so it completes within this
    // invocation (Vercel freezes the function right after the handler returns). A mail failure
    // must not fail the approval itself.
    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "approved", `#${result.value.resourceId}`, result.value.startTime, result.value.endTime)
        .catch((err) => this.logger.error("Failed to send resource booking approval notice", { err }));
    }

    return result;
  }

  async rejectBooking(facultyId: number, bookingId: number): Promise<Result<ResourceBookingDto>> {
    const bookingResult = await this.repo.findBookingById(bookingId);
    if (!bookingResult.ok) return bookingResult;

    const resourceResult = await this.assertResourceInFaculty(bookingResult.value.resourceId, facultyId);
    if (!resourceResult.ok) return resourceResult;

    const result = await this.repo.rejectBooking(bookingId);
    if (!result.ok) return result;

    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "rejected", `#${result.value.resourceId}`, result.value.startTime, result.value.endTime)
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
      const resourceResult = await this.assertResourceInFaculty(bookingResult.value.resourceId, facultyId);
      if (!resourceResult.ok) return resourceResult;
      result = await this.repo.cancelBookingAsManager(bookingId);
    } else {
      result = await this.repo.cancelBooking(bookingId, userId);
    }
    if (!result.ok) return result;

    if (result.value.contactEmail) {
      await this.mailClient
        .sendNotice(result.value.contactEmail, "cancelled", `#${result.value.resourceId}`, result.value.startTime, result.value.endTime)
        .catch((err) => this.logger.error("Failed to send resource booking cancellation notice", { err }));
    }

    return { ok: true, value: undefined };
  }

  async listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    return this.repo.findBookingsForResource(resourceId);
  }

  async listBookingsForResourceOnDate(facultyId: number, resourceId: number, date: string): Promise<Result<ResourceBookingDto[]>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);
    return this.repo.findBookingsForResourceOnDate(resourceId, dayStart, dayEnd);
  }

  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>> {
    return this.repo.findBookingsForUser(userId);
  }

  listPendingBookings(facultyId: number): Promise<Result<ResourceBookingDto[]>> {
    return this.repo.findPendingBookingsForFaculty(facultyId);
  }
}
