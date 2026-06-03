import { useSubjectSlots, useMyBookings, useBookSlot, useCancelBooking } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";

interface StudentOfficeHoursPanelProps {
  subjectId: number;
}

export function StudentOfficeHoursPanel({ subjectId }: StudentOfficeHoursPanelProps) {
  const { data: slots = [],    isLoading: slotsLoading }    = useSubjectSlots(subjectId);
  const { data: myBookings = []                           }  = useMyBookings();
  const { mutate: book }   = useBookSlot(subjectId);
  const { mutate: cancel } = useCancelBooking(subjectId);

  const bookedSlotIds = new Set(myBookings.map((b) => b.slotId));

  if (slotsLoading) {
    return <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Učitavanje...</div>;
  }

  if (slots.length === 0) {
    return <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema dostupnih termina za konsultacije</div>;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
        Konsultacije
      </h3>
      <div className="space-y-2">
        {slots.map((slot) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            role="student"
            isBooked={bookedSlotIds.has(slot.id)}
            onBook={()   => book({ slotId: slot.id })}
            onCancel={()  => cancel(slot.id)}
          />
        ))}
      </div>
    </div>
  );
}
