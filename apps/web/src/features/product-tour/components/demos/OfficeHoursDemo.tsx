import { useState } from "react";
import { SlotCard } from "../../../officeHours/components/SlotCard";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockOfficeHourSlots } from "../../models/mockOfficeHourSlots";

export function OfficeHoursDemo({ role }: { role: "assistant" | "student" }) {
  const { t } = useNamespace("productTour");
  const [slots, setSlots] = useState(() => buildMockOfficeHourSlots(t));
  const [bookedIds, setBookedIds] = useState<number[]>([]);

  const setBookingCount = (id: number, delta: number) =>
    setSlots((prev) => prev.map((slot) => (slot.id === id ? { ...slot, bookingCount: slot.bookingCount + delta } : slot)));

  return (
    <div className="flex flex-col gap-3">
      {slots.map((slot, index) => (
        <SlotCard
          key={slot.id}
          slot={slot}
          index={index + 1}
          role={role}
          isBooked={bookedIds.includes(slot.id)}
          onBook={role === "student" ? () => {
            setBookedIds((prev) => [...prev, slot.id]);
            setBookingCount(slot.id, 1);
          } : undefined}
          onCancel={role === "student" ? () => {
            setBookedIds((prev) => prev.filter((id) => id !== slot.id));
            setBookingCount(slot.id, -1);
          } : undefined}
          onDelete={role === "assistant" ? () => setSlots((prev) => prev.filter((item) => item.id !== slot.id)) : undefined}
        />
      ))}
    </div>
  );
}
