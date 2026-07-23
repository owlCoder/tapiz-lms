import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import type { ResourceType } from "@tapizlabs/sdk/resource-booking";

export const rbKeys = {
  resources:         ()               => ["resource-booking", "resources"] as const,
  bookableResources: ()               => ["resource-booking", "bookable-resources"] as const,
  bookings:          (resourceId: number) => ["resource-booking", "bookings", resourceId] as const,
  myBookings:        ()               => ["resource-booking", "my-bookings"] as const,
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

export function useMyResourceBookings() {
  return useQuery({
    queryKey: rbKeys.myBookings(),
    queryFn:  () => resourceBookingService.getMyBookings().then((r) => r.data),
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.createBooking,
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: rbKeys.bookings(variables.resourceId) });
      qc.invalidateQueries({ queryKey: rbKeys.myBookings() });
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
