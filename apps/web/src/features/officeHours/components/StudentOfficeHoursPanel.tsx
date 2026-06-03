import { useSubjectSlots, useMyBookings, useBookSlot, useCancelBooking } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";

interface StudentOfficeHoursPanelProps {
  subjectId: number;
}

export function StudentOfficeHoursPanel({ subjectId }: StudentOfficeHoursPanelProps) {
  const { data: slots = [],  isLoading } = useSubjectSlots(subjectId);
  const { data: myBookings = []        } = useMyBookings();
  const { mutate: book   } = useBookSlot(subjectId);
  const { mutate: cancel } = useCancelBooking(subjectId);

  const bookedSlotIds = new Set(myBookings.map((b) => b.slotId));

  if (isLoading) {
    return <div className="text-sm text-txt-3">Učitavanje...</div>;
  }

  if (slots.length === 0) {
    return <div className="text-sm text-txt-3">Nema dostupnih termina za konsultacije</div>;
  }

  return (
    <div className="space-y-3">
      <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">Konsultacije</div>
      <div className="space-y-2">
        {slots.map((slot) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            role="student"
            isBooked={bookedSlotIds.has(slot.id)}
            onBook={() => book({ slotId: slot.id })}
            onCancel={() => cancel(slot.id)}
          />
        ))}
      </div>
    </div>
  );
}
