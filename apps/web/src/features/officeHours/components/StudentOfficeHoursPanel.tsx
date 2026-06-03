import { useTranslation } from "react-i18next";
import { useSubjectSlots, useMyBookings, useBookSlot, useCancelBooking } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import * as Icon from "../../../shared/components/icons";

interface StudentOfficeHoursPanelProps {
  subjectId: number;
}

export function StudentOfficeHoursPanel({ subjectId }: StudentOfficeHoursPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: slots = [],  isLoading } = useSubjectSlots(subjectId);
  const { data: myBookings = []        } = useMyBookings();
  const { mutate: book   } = useBookSlot(subjectId);
  const { mutate: cancel } = useCancelBooking(subjectId);

  const bookedSlotIds = new Set(myBookings.map((b) => b.slotId));

  if (isLoading) {
    return <div className="text-sm text-txt-3">{t("officeHours.loading")}</div>;
  }

  if (slots.length === 0) {
    return <EmptyState icon={<Icon.OfficeHours size={22} />} message={t("officeHours.emptyStudent")} />;
  }

  return (
    <div className="space-y-3">
      <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{t("officeHours.title")}</div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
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
