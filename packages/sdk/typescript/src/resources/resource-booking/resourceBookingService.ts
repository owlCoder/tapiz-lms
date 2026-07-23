import { resourceBookingApi } from "../../client/generatedApi";

export type ResourceType = "room" | "equipment" | "lab";
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled";
export type BookedByRole = "assistant" | "faculty_manager";

export interface ResourceDto {
  id:          number;
  facultyId:   number;
  name:        string;
  type:        ResourceType;
  capacity:    number | null;
  description: string;
  isActive:    boolean;
  createdAt:   string;
}

export interface ResourceBookingDto {
  id:             number;
  resourceId:     number;
  bookedByUserId: number | null;
  bookedByRole:   BookedByRole;
  startTime:      string;
  endTime:        string;
  status:         BookingStatus;
  purpose:        string;
  guestName:      string | null;
  guestEmail:     string | null;
  departmentId:   number | null;
  chairId:        number | null;
  studyProgramId: number | null;
  contactEmail:   string;
  createdAt:      string;
  cancelledAt:    string | null;
  decidedAt:      string | null;
}

export interface BookingOrgContext {
  departmentId?:   number | null;
  chairId?:        number | null;
  studyProgramId?: number | null;
}

/**
 * Delegates to the generated `ResourceBookingApi` client (`client/generatedApi.ts`) —
 * RouteContract pattern, see `apps/api/CLAUDE.md`. Methods return the raw `AxiosResponse`
 * promise (not unwrapped), matching the `office-hours` resource convention: consumers call
 * `.then(r => r.data)` themselves.
 */
export const resourceBookingService = {
  // ── Resource inventory (faculty manager) ────────────────────────────────
  createResource: (data: {
    name:         string;
    type:         ResourceType;
    capacity?:    number;
    description?: string;
  }) =>
    resourceBookingApi.resourceBookingCreateResource({
      ...data,
      description: data.description ?? "",
    }),

  listResources: () => resourceBookingApi.resourceBookingListResources(),

  updateResource: (
    resourceId: number,
    data: {
      name:         string;
      type:         ResourceType;
      capacity?:    number;
      description?: string;
      isActive?:    boolean;
    },
  ) =>
    resourceBookingApi.resourceBookingUpdateResource(resourceId, {
      ...data,
      description: data.description ?? "",
    }),

  deleteResource: (resourceId: number) => resourceBookingApi.resourceBookingDeleteResource(resourceId),

  // ── Booking (assistant + faculty manager) ───────────────────────────────
  listBookableResources: () => resourceBookingApi.resourceBookingListBookable(),

  getResourceBookings: (resourceId: number) => resourceBookingApi.resourceBookingListForResource(resourceId),

  /** Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD`. */
  getResourceBookingsForDate: (resourceId: number, date: string) =>
    resourceBookingApi.resourceBookingListForResourceOnDate(resourceId, date),

  /** FM-only: direct booking, confirmed immediately. Guest fields (set together) make it a guest booking. */
  createBooking: (data: BookingOrgContext & {
    resourceId:  number;
    startTime:   string;
    endTime:     string;
    purpose?:    string;
    guestName?:  string;
    guestEmail?: string;
  }) =>
    resourceBookingApi.resourceBookingCreate({
      ...data,
      purpose: data.purpose ?? "",
    }),

  /** Assistant-only: submits a pending request. */
  requestBooking: (data: BookingOrgContext & {
    resourceId: number;
    startTime:  string;
    endTime:    string;
    purpose?:   string;
  }) =>
    resourceBookingApi.resourceBookingRequest({
      ...data,
      purpose: data.purpose ?? "",
    }),

  /** FM-only: pending -> confirmed, optionally overriding org-context. */
  approveBooking: (bookingId: number, orgContext: BookingOrgContext = {}) =>
    resourceBookingApi.resourceBookingApprove(bookingId, orgContext),

  /** FM-only: pending -> rejected. */
  rejectBooking: (bookingId: number) => resourceBookingApi.resourceBookingReject(bookingId),

  cancelBooking: (bookingId: number) => resourceBookingApi.resourceBookingCancel(bookingId),

  getMyBookings: () => resourceBookingApi.resourceBookingMyBookings(),

  /** FM approval tab: pending assistant requests across the faculty's resources. */
  listPendingBookings: () => resourceBookingApi.resourceBookingListPending(),
};
