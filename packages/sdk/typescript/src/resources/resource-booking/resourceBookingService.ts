import { resourceBookingApi } from "../../client/generatedApi";

export type RoomType = "classroom" | "lecture_hall" | "lab" | "office" | "defense_hall";
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled";
export type BookedByRole = "assistant" | "faculty_manager";
export type BookingType = "lecture" | "exercise" | "meeting" | "defense" | "other";

export interface RoomDto {
  id:          number;
  facultyId:   number;
  name:        string;
  roomType:    RoomType;
  capacity:    number | null;
  description: string;
  isActive:    boolean;
  createdAt:   string;
}

export interface RoomEquipmentDto {
  id:       number;
  roomId:   number;
  name:     string;
  quantity: number;
  note:     string;
}

/** Standalone-bookable equipment only (rooms live in `RoomDto` now). */
export interface ResourceDto {
  id:            number;
  facultyId:     number;
  name:          string;
  equipmentType: string;
  capacity:      number | null;
  description:   string;
  isActive:      boolean;
  createdAt:     string;
}

export interface BookingEquipmentDto {
  resourceId: number;
  quantity:   number;
}

export interface ResourceBookingDto {
  id:             number;
  /** Exactly one of `roomId` / `resourceId` is set. */
  roomId:         number | null;
  resourceId:     number | null;
  bookedByUserId: number | null;
  bookedByRole:   BookedByRole;
  startTime:      string;
  endTime:        string;
  status:         BookingStatus;
  bookingType:    BookingType;
  purpose:        string;
  candidateName:  string | null;
  mentorName:     string | null;
  thesisTitle:    string | null;
  guestName:      string | null;
  guestEmail:     string | null;
  departmentId:   number | null;
  chairId:        number | null;
  studyProgramId: number | null;
  contactEmail:   string;
  extraEquipment: BookingEquipmentDto[];
  createdAt:      string;
  cancelledAt:    string | null;
  decidedAt:      string | null;
}

export interface BookingOrgContext {
  departmentId?:   number | null;
  chairId?:        number | null;
  studyProgramId?: number | null;
}

/** Defense-only structured fields, required together when `bookingType === "defense"`. */
export interface DefenseFields {
  candidateName?: string;
  mentorName?:    string;
  thesisTitle?:   string;
}

/**
 * Delegates to the generated `ResourceBookingApi` client (`client/generatedApi.ts`) —
 * RouteContract pattern, see `apps/api/CLAUDE.md`. Methods return the raw `AxiosResponse`
 * promise (not unwrapped), matching the `office-hours` resource convention: consumers call
 * `.then(r => r.data)` themselves.
 */
export const resourceBookingService = {
  // ── Rooms (faculty manager) ─────────────────────────────────────────────
  createRoom: (data: {
    name:         string;
    roomType:     RoomType;
    capacity?:    number;
    description?: string;
  }) =>
    resourceBookingApi.resourceBookingCreateRoom({
      ...data,
      description: data.description ?? "",
    }),

  listRooms: () => resourceBookingApi.resourceBookingListRooms(),

  updateRoom: (
    roomId: number,
    data: {
      name:         string;
      roomType:     RoomType;
      capacity?:    number;
      description?: string;
      isActive?:    boolean;
    },
  ) =>
    resourceBookingApi.resourceBookingUpdateRoom(roomId, {
      ...data,
      description: data.description ?? "",
    }),

  deleteRoom: (roomId: number) => resourceBookingApi.resourceBookingDeleteRoom(roomId),

  // ── Room equipment (fixed inventory, faculty manager) ───────────────────
  listRoomEquipment: (roomId: number) => resourceBookingApi.resourceBookingListRoomEquipment(roomId),

  addRoomEquipment: (roomId: number, data: { name: string; quantity?: number; note?: string }) =>
    resourceBookingApi.resourceBookingAddRoomEquipment(roomId, {
      ...data,
      quantity: data.quantity ?? 1,
      note: data.note ?? "",
    }),

  updateRoomEquipment: (roomId: number, equipmentId: number, data: { name: string; quantity?: number; note?: string }) =>
    resourceBookingApi.resourceBookingUpdateRoomEquipment(roomId, equipmentId, {
      ...data,
      quantity: data.quantity ?? 1,
      note: data.note ?? "",
    }),

  removeRoomEquipment: (roomId: number, equipmentId: number) =>
    resourceBookingApi.resourceBookingRemoveRoomEquipment(roomId, equipmentId),

  // ── Standalone-bookable equipment (faculty manager) ─────────────────────
  createResource: (data: {
    name:           string;
    equipmentType?: string;
    capacity?:      number;
    description?:   string;
  }) =>
    resourceBookingApi.resourceBookingCreateResource({
      ...data,
      equipmentType: data.equipmentType ?? "",
      description: data.description ?? "",
    }),

  listResources: () => resourceBookingApi.resourceBookingListResources(),

  updateResource: (
    resourceId: number,
    data: {
      name:           string;
      equipmentType?: string;
      capacity?:      number;
      description?:   string;
      isActive?:      boolean;
    },
  ) =>
    resourceBookingApi.resourceBookingUpdateResource(resourceId, {
      ...data,
      equipmentType: data.equipmentType ?? "",
      description: data.description ?? "",
    }),

  deleteResource: (resourceId: number) => resourceBookingApi.resourceBookingDeleteResource(resourceId),

  // ── Booking (assistant + faculty manager) ───────────────────────────────
  listBookableRooms: () => resourceBookingApi.resourceBookingListBookableRooms(),

  listBookableResources: () => resourceBookingApi.resourceBookingListBookable(),

  /** Read-only room equipment lookup for the booking flow (shown alongside the room picker). */
  getRoomEquipmentForBooking: (roomId: number) => resourceBookingApi.resourceBookingGetRoomEquipmentForBooking(roomId),

  getRoomBookings: (roomId: number) => resourceBookingApi.resourceBookingListForRoom(roomId),

  /**
   * Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD` in the caller's local
   * calendar. `tzOffsetMinutes` (`Date.getTimezoneOffset()`) lets the server compute the correct
   * local-day window instead of assuming UTC.
   */
  getRoomBookingsForDate: (roomId: number, date: string, tzOffsetMinutes?: number) =>
    resourceBookingApi.resourceBookingListForRoomOnDate(roomId, date, tzOffsetMinutes),

  getResourceBookings: (resourceId: number) => resourceBookingApi.resourceBookingListForResource(resourceId),

  /** Day-scoped occupancy for the timeline view. `date` is `YYYY-MM-DD` in the caller's local calendar. */
  getResourceBookingsForDate: (resourceId: number, date: string, tzOffsetMinutes?: number) =>
    resourceBookingApi.resourceBookingListForResourceOnDate(resourceId, date, tzOffsetMinutes),

  /**
   * FM-only: direct booking, confirmed immediately. Guest fields (set together) make it a
   * guest booking; `bookedForAssistantId` books on behalf of an existing faculty assistant/
   * instructor instead (mutually exclusive with guest fields). Targets exactly one of
   * `roomId`/`resourceId`; `extraEquipment` is only meaningful alongside `roomId`.
   */
  createBooking: (data: BookingOrgContext & DefenseFields & {
    roomId?:      number;
    resourceId?:  number;
    startTime:    string;
    endTime:      string;
    bookingType?: BookingType;
    purpose?:     string;
    guestName?:   string;
    guestEmail?:  string;
    bookedForAssistantId?: number;
    extraEquipment?: BookingEquipmentDto[];
  }) =>
    resourceBookingApi.resourceBookingCreate({
      ...data,
      bookingType: data.bookingType ?? "lecture",
      purpose: data.purpose ?? "",
      extraEquipment: data.extraEquipment ?? [],
    }),

  /** Assistant-only: submits a pending request. */
  requestBooking: (data: BookingOrgContext & DefenseFields & {
    roomId?:      number;
    resourceId?:  number;
    startTime:    string;
    endTime:      string;
    bookingType?: BookingType;
    purpose?:     string;
    extraEquipment?: BookingEquipmentDto[];
  }) =>
    resourceBookingApi.resourceBookingRequest({
      ...data,
      bookingType: data.bookingType ?? "lecture",
      purpose: data.purpose ?? "",
      extraEquipment: data.extraEquipment ?? [],
    }),

  /** FM-only: pending -> confirmed, optionally overriding org-context. */
  approveBooking: (bookingId: number, orgContext: BookingOrgContext = {}) =>
    resourceBookingApi.resourceBookingApprove(bookingId, orgContext),

  /** FM-only: pending -> rejected. */
  rejectBooking: (bookingId: number) => resourceBookingApi.resourceBookingReject(bookingId),

  cancelBooking: (bookingId: number) => resourceBookingApi.resourceBookingCancel(bookingId),

  getMyBookings: () => resourceBookingApi.resourceBookingMyBookings(),

  /** FM approval tab: pending assistant requests across the faculty's rooms and resources. */
  listPendingBookings: () => resourceBookingApi.resourceBookingListPending(),
};
