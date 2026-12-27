import { useState } from "react";
import { Button, Check, Trash, X } from "@tapizlabs/ui";
import { SlotRow } from "../../../officeHours/components/SlotRow";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockOfficeHourSlots } from "../../models/mockOfficeHourSlots";

export function OfficeHoursDemo({ role }: { role: "assistant" | "student" }) {
  const { t } = useNamespace(["productTour", "subjects"]);
  const [slots, setSlots] = useState(() => buildMockOfficeHourSlots(t));
  const [bookedIds, setBookedIds] = useState<number[]>([]);

  const setBooked = (id: number, booked: boolean) => {
    setBookedIds((previous) => (booked ? [...previous, id] : previous.filter((item) => item !== id)));
    setSlots((previous) => previous.map((slot) => (slot.id === id ? { ...slot, bookingCount: slot.bookingCount + (booked ? 1 : -1) } : slot)));
  };

  return (
    <ul className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) *:first:border-t-0">
      {slots.map((slot) => {
        const booked = bookedIds.includes(slot.id);
        return (
          <SlotRow key={slot.id} slot={slot} booked={booked}>
            {role === "assistant" ? (
              <Button type="button" variant="ghost" size="sm" icon={<Trash size={14} />} onClick={() => setSlots((previous) => previous.filter((item) => item.id !== slot.id))}>
                {t("officeHours.delete", { ns: "subjects" })}
              </Button>
            ) : booked ? (
              <Button type="button" variant="secondary" size="sm" icon={<X size={14} />} onClick={() => setBooked(slot.id, false)}>
                {t("officeHours.cancelBooking", { ns: "subjects" })}
              </Button>
            ) : slot.bookingCount < slot.maxBookings ? (
              <Button type="button" variant="primary" size="sm" icon={<Check size={14} />} onClick={() => setBooked(slot.id, true)}>
                {t("officeHours.book", { ns: "subjects" })}
              </Button>
            ) : null}
          </SlotRow>
        );
      })}
    </ul>
  );
}
