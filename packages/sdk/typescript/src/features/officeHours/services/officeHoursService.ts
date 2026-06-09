import apiClient from "../../../services/apiClient";

export interface SlotDto {
  id:           number;
  assistantId:  number;
  subjectId:    number | null;
  startsAt:     string;
  endsAt:       string;
  location:     string;
  maxBookings:  number;
  isActive:     boolean;
  notes:        string;
  createdAt:    string;
  bookingCount: number;
}

export interface BookingDto {
  id:          number;
  slotId:      number;
  studentId:   number;
  status:      string;
  note:        string;
  bookedAt:    string;
  cancelledAt: string | null;
  smer:        string | null;
  indexNumber: number | null;
  enrollmentYear: number | null;
}

export const officeHoursService = {
  createSlot: (data: {
    subjectId?:   number | null;
    startsAt:     string;
    endsAt:       string;
    location?:    string;
    maxBookings?: number;
    notes?:       string;
  }) => apiClient.post<SlotDto>("/office-hours/slots", data),

  listSlots: (upcoming = true) =>
    apiClient.get<SlotDto[]>("/office-hours/slots", { params: { upcoming: String(upcoming) } }),

  updateSlot: (
    slotId: number,
    data: {
      subjectId?: number | null;
      startsAt: string;
      endsAt: string;
      location?: string;
      maxBookings?: number;
      notes?: string;
    },
  ) => apiClient.patch<SlotDto>(`/office-hours/slots/${slotId}`, data),

  deleteSlot: (slotId: number) =>
    apiClient.delete<{ message: string }>(`/office-hours/slots/${slotId}`),

  getSlotBookings: (slotId: number) =>
    apiClient.get<BookingDto[]>(`/office-hours/slots/${slotId}/bookings`),

  listBySubject: (subjectId: number) =>
    apiClient.get<SlotDto[]>(`/office-hours/subject/${subjectId}`),

  book: (slotId: number, note?: string) =>
    apiClient.post<BookingDto>(`/office-hours/slots/${slotId}/book`, { note: note ?? "" }),

  cancelBooking: (slotId: number) =>
    apiClient.delete<{ message: string }>(`/office-hours/slots/${slotId}/book`),

  getMyBookings: () =>
    apiClient.get<BookingDto[]>("/office-hours/my-bookings"),
};
