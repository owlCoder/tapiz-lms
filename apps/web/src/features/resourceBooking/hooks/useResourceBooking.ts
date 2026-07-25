import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import type { BookingOrgContext, RoomType } from "@tapizlabs/sdk/resource-booking";

export const rbKeys = {
  rooms:              ()               => ["resource-booking", "rooms"] as const,
  roomEquipment:       (roomId: number) => ["resource-booking", "room-equipment", roomId] as const,
  // Distinct from `roomEquipment`: same room, but the booking-plane endpoint returns a different
  // payload than the FM admin one. Sharing a key made whichever mounted first serve both.
  roomEquipmentForBooking: (roomId: number) => ["resource-booking", "room-equipment-booking", roomId] as const,
  bookableRooms:       ()               => ["resource-booking", "bookable-rooms"] as const,
  resources:          ()               => ["resource-booking", "resources"] as const,
  bookableResources:  ()               => ["resource-booking", "bookable-resources"] as const,
  roomBookings:        (roomId: number) => ["resource-booking", "room-bookings", roomId] as const,
  roomBookingsForDate: (roomId: number, date: string) => ["resource-booking", "room-bookings", roomId, date] as const,
  bookings:           (resourceId: number) => ["resource-booking", "bookings", resourceId] as const,
  bookingsForDate:    (resourceId: number, date: string) => ["resource-booking", "bookings", resourceId, date] as const,
  myBookings:         ()               => ["resource-booking", "my-bookings"] as const,
  pendingBookings:    ()               => ["resource-booking", "pending-bookings"] as const,
};

// ── Rooms (faculty manager) ─────────────────────────────────────────────────

export function useRooms() {
  return useQuery({
    queryKey: rbKeys.rooms(),
    queryFn:  () => resourceBookingService.listRooms().then((r) => r.data),
  });
}

export function useCreateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.createRoom,
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: rbKeys.rooms() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableRooms() });
    },
  });
}

export function useUpdateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, data }: {
      roomId: number;
      data: {
        name: string;
        roomType: RoomType;
        capacity?: number;
        description?: string;
        isActive?: boolean;
      };
    }) => resourceBookingService.updateRoom(roomId, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbKeys.rooms() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableRooms() });
    },
  });
}

export function useDeleteRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roomId: number) => resourceBookingService.deleteRoom(roomId),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: rbKeys.rooms() });
      qc.invalidateQueries({ queryKey: rbKeys.bookableRooms() });
    },
  });
}

// ── Room equipment (fixed inventory, faculty manager) ───────────────────────

export function useRoomEquipment(roomId: number) {
  return useQuery({
    queryKey: rbKeys.roomEquipment(roomId),
    queryFn:  () => resourceBookingService.listRoomEquipment(roomId).then((r) => r.data),
    enabled:  roomId > 0,
  });
}

export function useAddRoomEquipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, data }: { roomId: number; data: { name: string; quantity?: number; note?: string } }) =>
      resourceBookingService.addRoomEquipment(roomId, data).then((r) => r.data),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipment(variables.roomId) });
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipmentForBooking(variables.roomId) });
    },
  });
}

export function useUpdateRoomEquipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, equipmentId, data }: { roomId: number; equipmentId: number; data: { name: string; quantity?: number; note?: string } }) =>
      resourceBookingService.updateRoomEquipment(roomId, equipmentId, data).then((r) => r.data),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipment(variables.roomId) });
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipmentForBooking(variables.roomId) });
    },
  });
}

export function useRemoveRoomEquipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, equipmentId }: { roomId: number; equipmentId: number }) =>
      resourceBookingService.removeRoomEquipment(roomId, equipmentId),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipment(variables.roomId) });
      qc.invalidateQueries({ queryKey: rbKeys.roomEquipmentForBooking(variables.roomId) });
    },
  });
}

// ── Standalone-bookable equipment (faculty manager) ─────────────────────────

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
        equipmentType?: string;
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

// ── Booking (assistant + faculty manager) ───────────────────────────────────

export function useBookableRooms() {
  return useQuery({
    queryKey: rbKeys.bookableRooms(),
    queryFn:  () => resourceBookingService.listBookableRooms().then((r) => r.data),
  });
}

export function useBookableResources() {
  return useQuery({
    queryKey: rbKeys.bookableResources(),
    queryFn:  () => resourceBookingService.listBookableResources().then((r) => r.data),
  });
}

/** A room's fixed inventory, shown read-only alongside the room picker during booking. */
export function useRoomEquipmentForBooking(roomId: number) {
  return useQuery({
    queryKey: rbKeys.roomEquipmentForBooking(roomId),
    queryFn:  () => resourceBookingService.getRoomEquipmentForBooking(roomId).then((r) => r.data),
    enabled:  roomId > 0,
  });
}

export function useRoomBookings(roomId: number) {
  return useQuery({
    queryKey: rbKeys.roomBookings(roomId),
    queryFn:  () => resourceBookingService.getRoomBookings(roomId).then((r) => r.data),
    enabled:  roomId > 0,
  });
}

/** Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD` in the browser's local calendar. */
export function useRoomBookingsForDate(roomId: number, date: string) {
  return useQuery({
    queryKey: rbKeys.roomBookingsForDate(roomId, date),
    queryFn:  () => resourceBookingService.getRoomBookingsForDate(roomId, date, new Date().getTimezoneOffset()).then((r) => r.data),
    enabled:  roomId > 0 && date.length > 0,
  });
}

export function useResourceBookings(resourceId: number) {
  return useQuery({
    queryKey: rbKeys.bookings(resourceId),
    queryFn:  () => resourceBookingService.getResourceBookings(resourceId).then((r) => r.data),
    enabled:  resourceId > 0,
  });
}

/** Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD` in the browser's local calendar. */
export function useResourceBookingsForDate(resourceId: number, date: string) {
  return useQuery({
    queryKey: rbKeys.bookingsForDate(resourceId, date),
    queryFn:  () => resourceBookingService.getResourceBookingsForDate(resourceId, date, new Date().getTimezoneOffset()).then((r) => r.data),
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

/** FM-only: direct booking (confirmed immediately) or guest booking. Targets a room or standalone equipment. */
export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resourceBookingService.createBooking,
    onSuccess: (_res, variables) => {
      if (variables.roomId != null) {
        qc.invalidateQueries({ queryKey: rbKeys.roomBookings(variables.roomId) });
        qc.invalidateQueries({ queryKey: ["resource-booking", "room-bookings", variables.roomId] });
      }
      if (variables.resourceId != null) {
        qc.invalidateQueries({ queryKey: rbKeys.bookings(variables.resourceId) });
        qc.invalidateQueries({ queryKey: ["resource-booking", "bookings", variables.resourceId] });
      }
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
      if (variables.roomId != null) qc.invalidateQueries({ queryKey: ["resource-booking", "room-bookings", variables.roomId] });
      if (variables.resourceId != null) qc.invalidateQueries({ queryKey: ["resource-booking", "bookings", variables.resourceId] });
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
      qc.invalidateQueries({ queryKey: ["resource-booking", "room-bookings"] });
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
      qc.invalidateQueries({ queryKey: ["resource-booking", "room-bookings"] });
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings"] });
    },
  });
}

export function useCancelResourceBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: number) => resourceBookingService.cancelBooking(bookingId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["resource-booking", "room-bookings"] });
      qc.invalidateQueries({ queryKey: ["resource-booking", "bookings"] });
      qc.invalidateQueries({ queryKey: rbKeys.myBookings() });
    },
  });
}
