import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, EmptyState, OfficeHours, X } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useBookSlot, useCancelBooking, useMyBookings, useSubjectSlots } from "../hooks/useOfficeHours";
import { SlotRow } from "./SlotRow";

interface StudentOfficeHoursPanelProps {
  subjectId: number;
  initialSlotId?: number;
}

export function StudentOfficeHoursPanel({ subjectId, initialSlotId }: StudentOfficeHoursPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: slots = [], isLoading } = useSubjectSlots(subjectId);
  const { data: myBookings = [] } = useMyBookings();
  const { mutate: book, isPending: booking } = useBookSlot(subjectId);
  const { mutate: cancel, isPending: cancelling } = useCancelBooking(subjectId);

  const bookedSlotIds = useMemo(() => new Set(myBookings.map((item) => item.slotId)), [myBookings]);

  if (isLoading) return <PageLoadingState />;

  if (slots.length === 0) {
    return <EmptyState size="compact" surface={false} icon={<OfficeHours size={20} />} title={t("officeHours.emptyStudentTitle")} description={t("officeHours.emptyStudent")} />;
  }

  return (
    <ul className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) *:first:border-t-0">
      {slots.map((slot) => {
        const booked = bookedSlotIds.has(slot.id);
        const full = slot.bookingCount >= slot.maxBookings;
        return (
          <SlotRow key={slot.id} slot={slot} booked={booked} focused={slot.id === initialSlotId}>
            {booked ? (
              <Button type="button" variant="secondary" size="sm" icon={<X size={14} />} loading={cancelling} onClick={() => cancel(slot.id)}>
                {t("officeHours.cancelBooking")}
              </Button>
            ) : full ? null : (
              <Button type="button" variant="primary" size="sm" icon={<Check size={14} />} loading={booking} onClick={() => book({ slotId: slot.id })}>
                {t("officeHours.book")}
              </Button>
            )}
          </SlotRow>
        );
      })}
    </ul>
  );
}
