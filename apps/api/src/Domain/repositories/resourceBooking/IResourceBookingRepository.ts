import type { ResourceBookingDto, ResourceDto, ResourceType } from "../../dto/resourceBooking/ResourceBookingDto";
import type { Result } from "../../../shared/result";

export interface ResourceInput {
  facultyId: number;
  name: string;
  type: ResourceType;
  capacity?: number | null;
  description?: string;
}

export interface ResourceUpdate {
  name: string;
  type: ResourceType;
  capacity?: number | null;
  description?: string;
  isActive?: boolean;
}

export interface ResourceBookingInput {
  resourceId: number;
  bookedByUserId: number;
  bookedByRole: "assistant" | "faculty_manager";
  startTime: Date;
  endTime: Date;
  purpose?: string;
}

export interface IResourceBookingRepository {
  createResource(data: ResourceInput): Promise<Result<ResourceDto>>;
  findResourcesByFaculty(facultyId: number): Promise<Result<ResourceDto[]>>;
  findResourceById(id: number): Promise<Result<ResourceDto>>;
  updateResource(id: number, facultyId: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(id: number, facultyId: number): Promise<Result<boolean>>;

  findOverlappingBookings(resourceId: number, startTime: Date, endTime: Date, excludeBookingId?: number): Promise<Result<ResourceBookingDto[]>>;
  createBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>>;
  cancelBooking(id: number, userId: number): Promise<Result<void>>;
  findBookingsForResource(resourceId: number): Promise<Result<ResourceBookingDto[]>>;
  findBookingsForUser(userId: number): Promise<Result<ResourceBookingDto[]>>;
}
