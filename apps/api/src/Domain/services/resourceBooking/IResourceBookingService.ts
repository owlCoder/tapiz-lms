import type { ResourceBookingDto, ResourceDto } from "../../dto/resourceBooking/ResourceBookingDto";
import type { BookingOrgContext, ResourceInput, ResourceUpdate } from "../../repositories/resourceBooking/IResourceBookingRepository";
import type { Result } from "../../../shared/result";

/** FM direct booking — confirmed immediately. Guest fields set together mean a guest booking (no assistant picked). */
export interface CreateManagedBookingInput extends BookingOrgContext {
  resourceId: number;
  startTime: Date;
  endTime: Date;
  purpose?: string;
  guestName?: string;
  guestEmail?: string;
}

/** Assistant request — created as `pending`. Org-context defaults from the assistant's profile when omitted. */
export interface RequestBookingInput extends BookingOrgContext {
  resourceId: number;
  startTime: Date;
  endTime: Date;
  purpose?: string;
}

export interface IResourceBookingService {
  createResource(facultyId: number, data: Omit<ResourceInput, "facultyId">): Promise<Result<ResourceDto>>;
  listResources(facultyId: number): Promise<Result<ResourceDto[]>>;
  updateResource(facultyId: number, id: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(facultyId: number, id: number): Promise<Result<boolean>>;

  listResourcesForBooking(facultyId: number): Promise<Result<ResourceDto[]>>;

  /** FM-only: creates a `confirmed` booking, optionally for a guest. */
  createManagedBooking(facultyId: number, data: CreateManagedBookingInput): Promise<Result<ResourceBookingDto>>;
  /** Assistant-only: creates a `pending` request, auto-filling org-context from the assistant's profile if not provided. Rejected at submission (409) if it overlaps a `confirmed` booking. */
  requestBooking(userId: number, facultyId: number, data: RequestBookingInput): Promise<Result<ResourceBookingDto>>;
  /** FM-only: pending -> confirmed, optionally overriding org-context. Emails the requesting assistant. */
  approveBooking(facultyId: number, bookingId: number, orgContext?: BookingOrgContext): Promise<Result<ResourceBookingDto>>;
  /** FM-only: pending -> rejected. Emails the booking's contact. */
  rejectBooking(facultyId: number, bookingId: number): Promise<Result<ResourceBookingDto>>;
  /** Assistant cancels their own confirmed booking, or FM cancels any booking on their faculty's resource. Emails the booking's contact. */
  cancelBooking(userId: number, role: "assistant" | "faculty_manager", facultyId: number, bookingId: number): Promise<Result<void>>;

  listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>>;
  /** Day-scoped occupancy for the timeline view (`date` is a `YYYY-MM-DD` local day, resolved server-side to a UTC range). */
  listBookingsForResourceOnDate(facultyId: number, resourceId: number, date: string): Promise<Result<ResourceBookingDto[]>>;
  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>>;
  /** FM approval tab. */
  listPendingBookings(facultyId: number): Promise<Result<ResourceBookingDto[]>>;
}
