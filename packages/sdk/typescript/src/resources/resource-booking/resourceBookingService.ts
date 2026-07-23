import { resourceBookingApi } from "../../client/generatedApi";

export type ResourceType = "room" | "equipment" | "lab";
export type BookingStatus = "confirmed" | "cancelled";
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
  bookedByUserId: number;
  bookedByRole:   BookedByRole;
  startTime:      string;
  endTime:        string;
  status:         BookingStatus;
  purpose:        string;
  createdAt:      string;
  cancelledAt:    string | null;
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

  createBooking: (data: {
    resourceId: number;
    startTime:  string;
    endTime:    string;
    purpose?:   string;
  }) =>
    resourceBookingApi.resourceBookingCreate({
      ...data,
      purpose: data.purpose ?? "",
    }),

  cancelBooking: (bookingId: number) => resourceBookingApi.resourceBookingCancel(bookingId),

  getMyBookings: () => resourceBookingApi.resourceBookingMyBookings(),
};
