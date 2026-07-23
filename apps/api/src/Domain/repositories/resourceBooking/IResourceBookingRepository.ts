import type {
  BookingEquipmentDto,
  BookingStatus,
  BookingType,
  ResourceBookingDto,
  ResourceDto,
  RoomDto,
  RoomEquipmentDto,
  RoomType,
} from "../../dto/resourceBooking/ResourceBookingDto";
import type { Result } from "../../../shared/result";

export interface RoomInput {
  facultyId: number;
  name: string;
  roomType: RoomType;
  capacity?: number | null;
  description?: string;
}

export interface RoomUpdate {
  name: string;
  roomType: RoomType;
  capacity?: number | null;
  description?: string;
  isActive?: boolean;
}

export interface RoomEquipmentInput {
  roomId: number;
  name: string;
  quantity?: number;
  note?: string;
}

export interface RoomEquipmentUpdate {
  name: string;
  quantity?: number;
  note?: string;
}

export interface ResourceInput {
  facultyId: number;
  name: string;
  equipmentType?: string;
  capacity?: number | null;
  description?: string;
}

export interface ResourceUpdate {
  name: string;
  equipmentType?: string;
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
  /** Exactly one of `roomId` / `resourceId` must be set. */
  roomId: number | null;
  resourceId: number | null;
  /** Null for guest bookings. */
  bookedByUserId: number | null;
  bookedByRole: "assistant" | "faculty_manager";
  startTime: Date;
  endTime: Date;
  bookingType: BookingType;
  purpose?: string;
  candidateName?: string | null;
  mentorName?: string | null;
  thesisTitle?: string | null;
  status: BookingStatus;
  guestName?: string | null;
  guestEmail?: string | null;
  contactEmail: string;
  /** Extra portable equipment requested alongside a room booking. */
  extraEquipment?: BookingEquipmentDto[];
}

export interface BookingApprovalUpdate extends BookingOrgContext {
  purpose?: string;
}

export interface IResourceBookingRepository {
  createRoom(data: RoomInput): Promise<Result<RoomDto>>;
  findRoomsByFaculty(facultyId: number): Promise<Result<RoomDto[]>>;
  findRoomById(id: number): Promise<Result<RoomDto>>;
  updateRoom(id: number, facultyId: number, data: RoomUpdate): Promise<Result<RoomDto>>;
  deleteRoom(id: number, facultyId: number): Promise<Result<boolean>>;

  listRoomEquipment(roomId: number): Promise<Result<RoomEquipmentDto[]>>;
  addRoomEquipment(data: RoomEquipmentInput): Promise<Result<RoomEquipmentDto>>;
  updateRoomEquipment(id: number, roomId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>>;
  removeRoomEquipment(id: number, roomId: number): Promise<Result<boolean>>;

  createResource(data: ResourceInput): Promise<Result<ResourceDto>>;
  findResourcesByFaculty(facultyId: number): Promise<Result<ResourceDto[]>>;
  findResourceById(id: number): Promise<Result<ResourceDto>>;
  updateResource(id: number, facultyId: number, data: ResourceUpdate): Promise<Result<ResourceDto>>;
  deleteResource(id: number, facultyId: number): Promise<Result<boolean>>;

  /** `roomId` xor `resourceId` — checks overlap against whichever primary target is set. */
  findOverlappingBookings(target: { roomId?: number; resourceId?: number }, startTime: Date, endTime: Date, excludeBookingId?: number): Promise<Result<ResourceBookingDto[]>>;
  /** Inserts a `confirmed` booking (FM direct/guest) after a `FOR UPDATE` overlap check against other `confirmed` bookings of the same primary target. */
  createConfirmedBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>>;
  /** Inserts a `pending` request; rejected outright (409) if it overlaps an already-`confirmed` booking of the same primary target. Does not conflict-check against other `pending` requests. */
  createPendingBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>>;
  findBookingById(id: number): Promise<Result<ResourceBookingDto>>;
  /** Transitions a `pending` booking to `confirmed`, re-checking overlap against `confirmed` bookings under `FOR UPDATE`. FM may override org-context fields. */
  approveBooking(id: number, update: BookingApprovalUpdate): Promise<Result<ResourceBookingDto>>;
  rejectBooking(id: number): Promise<Result<ResourceBookingDto>>;
  cancelBooking(id: number, userId: number): Promise<Result<ResourceBookingDto>>;
  /** FM cancel path — no `bookedByUserId` ownership check, scoped by the room's/resource's faculty instead (checked in the service). */
  cancelBookingAsManager(id: number): Promise<Result<ResourceBookingDto>>;
  /** Bookings for a single primary target (room xor resource). */
  findBookingsForTarget(target: { roomId?: number; resourceId?: number }): Promise<Result<ResourceBookingDto[]>>;
  /** Day-scoped occupancy for the timeline view: `[dayStart, dayEnd)` overlap, `pending` + `confirmed` only. */
  findBookingsForTargetOnDate(target: { roomId?: number; resourceId?: number }, dayStart: Date, dayEnd: Date): Promise<Result<ResourceBookingDto[]>>;
  findBookingsForUser(userId: number): Promise<Result<ResourceBookingDto[]>>;
  /** FM approval tab: pending assistant requests across all of the faculty's rooms and resources. */
  findPendingBookingsForFaculty(facultyId: number): Promise<Result<ResourceBookingDto[]>>;
}
