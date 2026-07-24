import type { BookingEquipmentDto, BookingType, ResourceBookingDto, ResourceDto, RoomDto, RoomEquipmentDto } from "../../dto/resourceBooking/ResourceBookingDto";
import type {
  BookingOrgContext,
  ResourceInput,
  ResourceUpdate,
  RoomEquipmentInput,
  RoomEquipmentUpdate,
  RoomInput,
  RoomUpdate,
} from "../../repositories/resourceBooking/IResourceBookingRepository";
import type { Result } from "../../../shared/result";

/** Extra portable equipment requested alongside a room booking (input shape mirrors `BookingEquipmentDto`). */
export type BookingExtraEquipmentInput = BookingEquipmentDto;

/** Defense-only structured fields, required together when `bookingType === "defense"`. */
export interface DefenseFields {
  candidateName?: string;
  mentorName?: string;
  thesisTitle?: string;
}

/** FM direct booking — confirmed immediately. Guest fields set together mean a guest booking (no assistant picked). */
export interface CreateManagedBookingInput extends BookingOrgContext, DefenseFields {
  /** Exactly one of `roomId` / `resourceId` must be set. */
  roomId?: number;
  resourceId?: number;
  startTime: Date;
  endTime: Date;
  bookingType?: BookingType;
  purpose?: string;
  guestName?: string;
  guestEmail?: string;
  /** Books on behalf of an existing faculty assistant/instructor — mutually exclusive with guestName/guestEmail. */
  bookedForAssistantId?: number;
  /** Only meaningful when `roomId` is set — extra portable equipment on top of the room's fixed inventory. */
  extraEquipment?: BookingExtraEquipmentInput[];
}

/** Assistant request — created as `pending`. Org-context defaults from the assistant's profile when omitted. */
export interface RequestBookingInput extends BookingOrgContext, DefenseFields {
  roomId?: number;
  resourceId?: number;
  startTime: Date;
  endTime: Date;
  bookingType?: BookingType;
  purpose?: string;
  extraEquipment?: BookingExtraEquipmentInput[];
}

export interface IResourceBookingService {
  createRoom(facultyId: number, data: Omit<RoomInput, "facultyId">): Promise<Result<RoomDto>>;
  listRooms(facultyId: number): Promise<Result<RoomDto[]>>;
  updateRoom(facultyId: number, id: number, data: RoomUpdate): Promise<Result<RoomDto>>;
  deleteRoom(facultyId: number, id: number): Promise<Result<boolean>>;

  listRoomEquipment(facultyId: number, roomId: number): Promise<Result<RoomEquipmentDto[]>>;
  addRoomEquipment(facultyId: number, roomId: number, data: Omit<RoomEquipmentInput, "roomId">): Promise<Result<RoomEquipmentDto>>;
  updateRoomEquipment(facultyId: number, roomId: number, itemId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>>;
  removeRoomEquipment(facultyId: number, roomId: number, itemId: number): Promise<Result<boolean>>;

  createResource(facultyId: number, data: Omit<ResourceInput, "facultyId">): Promise<Result<ResourceDto>>;
  listResources(facultyId: number): Promise<Result<ResourceDto[]>>;
  updateResource(facultyId: number, id: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(facultyId: number, id: number): Promise<Result<boolean>>;

  listRoomsForBooking(facultyId: number): Promise<Result<RoomDto[]>>;
  listResourcesForBooking(facultyId: number): Promise<Result<ResourceDto[]>>;

  /** FM-only: creates a `confirmed` booking, optionally for a guest. */
  createManagedBooking(facultyId: number, data: CreateManagedBookingInput): Promise<Result<ResourceBookingDto>>;
  /** Assistant-only: creates a `pending` request, auto-filling org-context from the assistant's profile if not provided. Rejected at submission (409) if it overlaps a `confirmed` booking. */
  requestBooking(userId: number, facultyId: number, data: RequestBookingInput): Promise<Result<ResourceBookingDto>>;
  /** FM-only: pending -> confirmed, optionally overriding org-context. Emails the requesting assistant. */
  approveBooking(facultyId: number, bookingId: number, orgContext?: BookingOrgContext): Promise<Result<ResourceBookingDto>>;
  /** FM-only: pending -> rejected. Emails the booking's contact. */
  rejectBooking(facultyId: number, bookingId: number): Promise<Result<ResourceBookingDto>>;
  /** Assistant cancels their own confirmed booking, or FM cancels any booking on their faculty's room/resource. Emails the booking's contact. */
  cancelBooking(userId: number, role: "assistant" | "faculty_manager", facultyId: number, bookingId: number): Promise<Result<void>>;

  /** Bookings for a single primary target (room xor resource). */
  listBookingsForRoom(facultyId: number, roomId: number): Promise<Result<ResourceBookingDto[]>>;
  listBookingsForResource(facultyId: number, resourceId: number): Promise<Result<ResourceBookingDto[]>>;
  /** Day-scoped occupancy for the timeline view (`date` is a `YYYY-MM-DD` local day, resolved server-side to a UTC range). */
  listBookingsForRoomOnDate(facultyId: number, roomId: number, date: string, tzOffsetMinutes?: number): Promise<Result<ResourceBookingDto[]>>;
  listBookingsForResourceOnDate(facultyId: number, resourceId: number, date: string, tzOffsetMinutes?: number): Promise<Result<ResourceBookingDto[]>>;
  listMyBookings(userId: number): Promise<Result<ResourceBookingDto[]>>;
  /** FM approval tab. */
  listPendingBookings(facultyId: number): Promise<Result<ResourceBookingDto[]>>;
}
