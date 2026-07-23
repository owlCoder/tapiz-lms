export type ResourceType = "room" | "equipment" | "lab";
export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled";
export type BookedByRole = "assistant" | "faculty_manager";

export interface ResourceDto {
  id: number;
  facultyId: number;
  name: string;
  type: ResourceType;
  capacity: number | null;
  description: string;
  isActive: boolean;
  createdAt: Date;
}

export interface ResourceBookingDto {
  id: number;
  resourceId: number;
  /** Null for guest bookings (`guestName`/`guestEmail` are set instead). */
  bookedByUserId: number | null;
  bookedByRole: BookedByRole;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
  purpose: string;
  guestName: string | null;
  guestEmail: string | null;
  /** Org-context snapshot: auto-filled from the requesting assistant's profile, FM-overridable at approval. */
  departmentId: number | null;
  chairId: number | null;
  studyProgramId: number | null;
  /** Resolvable contact for cancellation/rejection notices: assistant's account email or guestEmail. */
  contactEmail: string;
  createdAt: Date;
  cancelledAt: Date | null;
  decidedAt: Date | null;
}
