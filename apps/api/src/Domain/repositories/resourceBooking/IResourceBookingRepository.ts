import type { BookingStatus, ResourceBookingDto, ResourceDto, ResourceType } from "../../dto/resourceBooking/ResourceBookingDto";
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

/** Org-context snapshot, shared by direct FM bookings and assistant requests. */
export interface BookingOrgContext {
  departmentId?: number | null;
  chairId?: number | null;
  studyProgramId?: number | null;
}

export interface ResourceBookingInput extends BookingOrgContext {
  resourceId: number;
  /** Null for guest bookings. */
  bookedByUserId: number | null;
  bookedByRole: "assistant" | "faculty_manager";
  startTime: Date;
  endTime: Date;
  purpose?: string;
  status: BookingStatus;
  guestName?: string | null;
  guestEmail?: string | null;
  contactEmail: string;
}

export interface BookingApprovalUpdate extends BookingOrgContext {
  purpose?: string;
}

export interface IResourceBookingRepository {
  createResource(data: ResourceInput): Promise<Result<ResourceDto>>;
  findResourcesByFaculty(facultyId: number): Promise<Result<ResourceDto[]>>;
  findResourceById(id: number): Promise<Result<ResourceDto>>;
  updateResource(id: number, facultyId: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(id: number, facultyId: number): Promise<Result<boolean>>;

  findOverlappingBookings(resourceId: number, startTime: Date, endTime: Date, excludeBookingId?: number): Promise<Result<ResourceBookingDto[]>>;
  /** Inserts a `confirmed` booking (FM direct/guest) after a `FOR UPDATE` overlap check against other `confirmed` bookings. */
  createConfirmedBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>>;
  /** Inserts a `pending` request; rejected outright (409) if it overlaps an already-`confirmed` booking. Does not conflict-check against other `pending` requests. */
  createPendingBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>>;
  findBookingById(id: number): Promise<Result<ResourceBookingDto>>;
  /** Transitions a `pending` booking to `confirmed`, re-checking overlap against `confirmed` bookings under `FOR UPDATE`. FM may override org-context fields. */
  approveBooking(id: number, update: BookingApprovalUpdate): Promise<Result<ResourceBookingDto>>;
  rejectBooking(id: number): Promise<Result<ResourceBookingDto>>;
  cancelBooking(id: number, userId: number): Promise<Result<ResourceBookingDto>>;
  /** FM cancel path — no `bookedByUserId` ownership check, scoped by resource's faculty instead (checked in the service). */
  cancelBookingAsManager(id: number): Promise<Result<ResourceBookingDto>>;
  findBookingsForResource(resourceId: number): Promise<Result<ResourceBookingDto[]>>;
  /** Day-scoped occupancy for the timeline view: `[dayStart, dayEnd)` overlap, `pending` + `confirmed` only. */
  findBookingsForResourceOnDate(resourceId: number, dayStart: Date, dayEnd: Date): Promise<Result<ResourceBookingDto[]>>;
  findBookingsForUser(userId: number): Promise<Result<ResourceBookingDto[]>>;
  /** FM approval tab: pending assistant requests across all of the faculty's resources. */
  findPendingBookingsForFaculty(facultyId: number): Promise<Result<ResourceBookingDto[]>>;
}
