import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { officeHoursService } from "@tapizlabs/sdk/resources/officeHours/officeHoursService";

export const ohKeys = {
  slots:      (upcoming?: boolean) => ["office-hours", "slots", upcoming] as const,
  bySubject:  (subjectId: number)  => ["office-hours", "subject", subjectId] as const,
  bookings:   (slotId: number)     => ["office-hours", "bookings", slotId] as const,
  myBookings: ()                   => ["office-hours", "my-bookings"] as const,
};

export function useAssistantSlots(upcoming = true) {
  return useQuery({
    queryKey: ohKeys.slots(upcoming),
    queryFn:  () => officeHoursService.listSlots(upcoming).then((r) => r.data),
  });
}

export function useSubjectSlots(subjectId: number) {
  return useQuery({
    queryKey: ohKeys.bySubject(subjectId),
    queryFn:  () => officeHoursService.listBySubject(subjectId).then((r) => r.data),
    enabled:  subjectId > 0,
  });
}

export function useMyBookings() {
  return useQuery({
    queryKey: ohKeys.myBookings(),
    queryFn:  () => officeHoursService.getMyBookings().then((r) => r.data),
  });
}

export function useSlotBookings(slotId: number) {
  return useQuery({
    queryKey: ohKeys.bookings(slotId),
    queryFn:  () => officeHoursService.getSlotBookings(slotId).then((r) => r.data),
    enabled:  slotId > 0,
  });
}

export function useCreateSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: officeHoursService.createSlot,
    onSuccess:  () => qc.invalidateQueries({ queryKey: ["office-hours", "slots"] }),
  });
}

export function useUpdateSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, data }: {
      slotId: number;
      data: {
        subjectId?: number | null;
        startsAt: string;
        endsAt: string;
        location?: string;
        maxBookings?: number;
        notes?: string;
      };
    }) => officeHoursService.updateSlot(slotId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["office-hours", "slots"] }),
  });
}

export function useDeleteSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slotId: number) => officeHoursService.deleteSlot(slotId),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ["office-hours", "slots"] }),
  });
}

export function useBookSlot(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slotId, note }: { slotId: number; note?: string }) =>
      officeHoursService.book(slotId, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ohKeys.bySubject(subjectId) });
      qc.invalidateQueries({ queryKey: ohKeys.myBookings() });
    },
  });
}

export function useCancelBooking(subjectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (slotId: number) => officeHoursService.cancelBooking(slotId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ohKeys.bySubject(subjectId) });
      qc.invalidateQueries({ queryKey: ohKeys.myBookings() });
    },
  });
}
