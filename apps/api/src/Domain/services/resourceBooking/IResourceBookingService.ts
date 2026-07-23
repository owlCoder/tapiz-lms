import type { ResourceBookingDto, ResourceDto } from "../../dto/resourceBooking/ResourceBookingDto";
import type { ResourceBookingInput, ResourceInput, ResourceUpdate } from "../../repositories/resourceBooking/IResourceBookingRepository";
import type { Result } from "../../../shared/result";

export interface IResourceBookingService {
  createResource(facultyId: number, data: Omit<ResourceInput, "facultyId">): Promise<Result<ResourceDto>>;
  listResources(facultyId: number): Promise<Result<ResourceDto[]>>;
  updateResource(facultyId: number, id: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(facultyId: number, id: number): Promise<Result<boolean>>;

  listResourcesForBooking(facultyId: number): Promise<Result<ResourceDto[]>>;
  createBooking(
    userId: number,
    role: "assistant" | "faculty_manager",
    facultyId: number,
    data: Omit<ResourceBookingInput, "bookedByUserId" | "bookedByRole">,
  ): Promise<Result<ResourceBookingDto>>;
  cancelBooking(userId: number, bookingId: number): Promise<Result<void>>;
  listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>>;
  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>>;
}
