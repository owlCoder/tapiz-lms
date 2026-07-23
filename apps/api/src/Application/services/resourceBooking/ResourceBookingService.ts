import type { ResourceBookingDto, ResourceDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  IResourceBookingRepository,
  ResourceBookingInput,
  ResourceInput,
  ResourceUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import type { IResourceBookingService } from "../../../Domain/services/resourceBooking/IResourceBookingService";
import { ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class ResourceBookingService implements IResourceBookingService {
  constructor(private readonly repo: IResourceBookingRepository) {}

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

  async createBooking(
    userId: number,
    role: "assistant" | "faculty_manager",
    facultyId: number,
    data: Omit<ResourceBookingInput, "bookedByUserId" | "bookedByRole">,
  ): Promise<Result<ResourceBookingDto>> {
    // end > start is enforced by the request Zod schema's `.refine`, not re-checked here.
    if (data.startTime < new Date()) {
      return ErrCode(MessageCode.RESOURCE_BOOKING_ALREADY_PAST);
    }

    const resourceResult = await this.repo.findResourceById(data.resourceId);
    if (!resourceResult.ok) return resourceResult;
    const resource = resourceResult.value;
    if (resource.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!resource.isActive) return ErrCode(MessageCode.RESOURCE_NOT_ACTIVE);

    return this.repo.createBooking({ ...data, bookedByUserId: userId, bookedByRole: role });
  }

  cancelBooking(userId: number, bookingId: number): Promise<Result<void>> {
    return this.repo.cancelBooking(bookingId, userId);
  }

  async listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>> {
    const resourceResult = await this.repo.findResourceById(resourceId);
    if (!resourceResult.ok) return resourceResult;
    if (resourceResult.value.facultyId !== facultyId) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    return this.repo.findBookingsForResource(resourceId);
  }

  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>> {
    return this.repo.findBookingsForUser(userId);
  }
}
