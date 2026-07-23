import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import type { BookingOrgContext, ResourceType } from "@tapizlabs/sdk/resource-booking";

export const rbKeys = {
  resources:         ()               => ["resource-booking", "resources"] as const,
  bookableResources: ()               => ["resource-booking", "bookable-resources"] as const,
  bookings:          (resourceId: number) => ["resource-booking", "bookings", resourceId] as const,
  bookingsForDate:   (resourceId: number, date: string) => ["resource-booking", "bookings", resourceId, date] as const,
  myBookings:        ()               => ["resource-booking", "my-bookings"] as const,
  pendingBookings:   ()               => ["resource-booking", "pending-bookings"] as const,
};

// ── Resource inventory (faculty manager) ──────────────────────────────────────

export function useResources() {
  return useQuery({
    queryKey: rbKeys.resources(),
    queryFn:  () => resourceBookingService.listResources().then((r) => r.data),
  });
}

export function useCreateResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.createResource,
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: rbKeys.resources() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableResources() });
    },
  });
}

export function useUpdateResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ resourceId, data }: {
      resourceId: number;
      data: {
        name: string;
        type: ResourceType;
        capacity?: number;
        description?: string;
        isActive?: boolean;
      };
    }) => resourceBookingService.updateResource(resourceId, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbKeys.resources() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableResources() });
    },
  });
}

export function useDeleteResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (resourceId: number) => resourceBookingService.deleteResource(resourceId),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: rbKeys.resources() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableResources() });
    },
  });
}

// ── Booking (assistant + faculty manager) ─────────────────────────────────────

export function useBookableResources() {
  return useQuery({
    queryKey: rbKeys.bookableResources(),
    queryFn:  () => resourceBookingService.listBookableResources().then((r) => r.data),
  });
}

export function useResourceBookings(resourceId: number) {
  return useQuery({
    queryKey: rbKeys.bookings(resourceId),
    queryFn:  () => resourceBookingService.getResourceBookings(resourceId).then((r) => r.data),
    enabled:  resourceId > 0,
  });
}

/** Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD`. */
export function useResourceBookingsForDate(resourceId: number, date: string) {
  return useQuery({
    queryKey: rbKeys.bookingsForDate(resourceId, date),
    queryFn:  () => resourceBookingService.getResourceBookingsForDate(resourceId, date).then((r) => r.data),
    enabled:  resourceId > 0 && date.length > 0,
  });
}

export function useMyResourceBookings() {
  return useQuery({
    queryKey: rbKeys.myBookings(),
    queryFn:  () => resourceBookingService.getMyBookings().then((r) => r.data),
  });
}

export function usePendingBookings() {
  return useQuery({
    queryKey: rbKeys.pendingBookings(),
    queryFn:  () => resourceBookingService.listPendingBookings().then((r) => r.data),
  });
}

/** FM-only: direct booking (confirmed immediately) or guest booking. */
export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.createBooking,
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: rbKeys.bookings(variables.resourceId) });
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings", variables.resourceId] });
      qc.invalidateQueries({ queryKey: rbKeys.myBookings() });
    },
  });
}

/** Assistant-only: submits a pending request. */
export function useRequestBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.requestBooking,
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings", variables.resourceId] });
      qc.invalidateQueries({ queryKey: rbKeys.myBookings() });
    },
  });
}

export function useApproveBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, orgContext }: { bookingId: number; orgContext?: BookingOrgContext }) =>
      resourceBookingService.approveBooking(bookingId, orgContext).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbKeys.pendingBookings() });
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings"] });
    },
  });
}

export function useRejectBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: number) => resourceBookingService.rejectBooking(bookingId).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbKeys.pendingBookings() });
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings"] });
    },
  });
}

export function useCancelResourceBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: number) => resourceBookingService.cancelBooking(bookingId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings"] });
      qc.invalidateQueries({ queryKey: rbKeys.myBookings() });
    },
  });
}
