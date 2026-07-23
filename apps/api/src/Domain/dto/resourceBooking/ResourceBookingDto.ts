export type ResourceType = "room" | "equipment" | "lab";
export type BookingStatus = "confirmed" | "cancelled";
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
  bookedByUserId: number;
  bookedByRole: BookedByRole;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
  purpose: string;
  createdAt: Date;
  cancelledAt: Date | null;
}
