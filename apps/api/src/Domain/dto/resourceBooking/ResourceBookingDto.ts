export type RoomType = "classroom" | "lecture_hall" | "lab" | "office" | "defense_hall";
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled";
export type BookedByRole = "assistant" | "faculty_manager";
export type BookingType = "lecture" | "exercise" | "meeting" | "defense" | "other";

export interface RoomDto {
  id: number;
  facultyId: number;
  name: string;
  roomType: RoomType;
  capacity: number | null;
  description: string;
  isActive: boolean;
  createdAt: Date;
}

/** A room's fixed equipment inventory — descriptive only, not itself bookable. */
export interface RoomEquipmentDto {
  id: number;
  roomId: number;
  name: string;
  quantity: number;
  note: string;
}

/** Standalone-bookable equipment (rooms live in `RoomDto` now). */
export interface ResourceDto {
  id: number;
  facultyId: number;
  name: string;
  equipmentType: string;
  capacity: number | null;
  description: string;
  isActive: boolean;
  createdAt: Date;
}

/** Extra portable equipment requested alongside a room booking. */
export interface BookingEquipmentDto {
  resourceId: number;
  quantity: number;
}

export interface ResourceBookingDto {
  id: number;
  /** Exactly one of `roomId` / `resourceId` is set. */
  roomId: number | null;
  resourceId: number | null;
  /** Null for guest bookings (`guestName`/`guestEmail` are set instead). */
  bookedByUserId: number | null;
  bookedByRole: BookedByRole;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
  bookingType: BookingType;
  purpose: string;
  /** Defense-only structured fields (`bookingType === "defense"`); null otherwise. */
  candidateName: string | null;
  mentorName: string | null;
  thesisTitle: string | null;
  guestName: string | null;
  guestEmail: string | null;
  /** Org-context snapshot: auto-filled from the requesting assistant's profile, FM-overridable at approval. */
  departmentId: number | null;
  chairId: number | null;
  studyProgramId: number | null;
  /** Resolvable contact for cancellation/rejection notices: assistant's account email or guestEmail. */
  contactEmail: string;
  /** Extra portable equipment requested alongside a room booking (empty for standalone-equipment bookings). */
  extraEquipment: BookingEquipmentDto[];
  createdAt: Date;
  cancelledAt: Date | null;
  decidedAt: Date | null;
}
