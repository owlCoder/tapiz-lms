import { useMemo } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { useSubjectSlots, useMyBookings, useBookSlot, useCancelBooking } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";
import { EmptyState } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface StudentOfficeHoursPanelProps {
  subjectId: number;
  initialSlotId?: number;
}

export function StudentOfficeHoursPanel({ subjectId, initialSlotId }: StudentOfficeHoursPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: slots = [],  isLoading } = useSubjectSlots(subjectId);
  const { data: myBookings = []        } = useMyBookings();
  const { mutate: book   } = useBookSlot(subjectId);
  const { mutate: cancel } = useCancelBooking(subjectId);

  const bookedSlotIds = useMemo(() => new Set(myBookings.map((booking) => booking.slotId)), [myBookings]);

  if (isLoading) {
    return (
      <PageLoadingState />
    );
  }

  if (slots.length === 0) {
    return <EmptyState glyph="schedule" icon={<Icon.OfficeHours size={22} />} message={t("officeHours.emptyStudent")} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-ink-100/60 px-3 py-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-txt-2">
          <Icon.OfficeHours size={14} className="text-txt-3" />
          {t("officeHours.title")}
        </div>
        <span className="rounded-full bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-xs font-semibold text-txt-2">{slots.length}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {slots.map((slot, index) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            index={index + 1}
            role="student"
            isBooked={bookedSlotIds.has(slot.id)}
            focused={slot.id === initialSlotId}
            onBook={() => book({ slotId: slot.id })}
            onCancel={() => cancel(slot.id)}
          />
        ))}
      </div>
    </div>
  );
}
