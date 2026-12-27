import { useTranslation } from "react-i18next";
import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import { Button, Edit, EmptyState, StatusBadge, Trash, Users } from "@tapizlabs/ui";
import { DetailPane } from "../../../shared/components/ui/DetailPane";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { dateLocale, formatTime } from "../../../utils/date";
import { useSlotBookings } from "../hooks/useOfficeHours";

interface SlotDetailProps {
  slot: SlotDto;
  subject?: string;
  onBack: () => void;
  /** Missing for a slot that has passed. */
  onEdit?: () => void;
  onDelete: () => void;
}

/** One office hours slot and who is coming. */
export function SlotDetail({ slot, subject, onBack, onEdit, onDelete }: SlotDetailProps) {
  const { t } = useTranslation("subjects");
  const { data = [], isLoading } = useSlotBookings(slot.id);
  const bookings = data.filter((booking) => booking.status === "confirmed");
  const day = new Date(slot.startsAt).toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" });

  const studentLabel = (booking: (typeof bookings)[number]) => {
    if (!booking.smer || !booking.indexNumber) return `#${booking.studentId}`;
    return `${booking.smer} ${booking.indexNumber}${booking.enrollmentYear ? `/${booking.enrollmentYear}` : ""}`;
  };

  return (
    <DetailPane
      title={`${day}, ${formatTime(slot.startsAt)} - ${formatTime(slot.endsAt)}`}
      back={{ label: t("exams.backToList"), onBack }}
      meta={(
        <>
          {slot.bookingCount >= slot.maxBookings && <StatusBadge variant="warning" label={t("officeHours.full")} />}
          {subject && <span>{subject}</span>}
          {slot.location && <span>{slot.location}</span>}
          <span>{t("officeHours.capacity", { booked: slot.bookingCount, total: slot.maxBookings })}</span>
        </>
      )}
      actions={(
        <>
          {onEdit && <Button size="sm" icon={<Edit size={14} />} onClick={onEdit}>{t("officeHours.edit")}</Button>}
          <Button size="sm" variant="ghost" icon={<Trash size={14} />} onClick={onDelete}>{t("officeHours.delete")}</Button>
        </>
      )}
    >
      {slot.notes && <p className="text-sm whitespace-pre-line text-txt-2">{slot.notes}</p>}
      <h3 className="text-xs font-semibold text-txt-3">{t("officeHours.attendeesTitle")}</h3>
      {isLoading ? (
        <PageLoadingState />
      ) : bookings.length === 0 ? (
        <EmptyState size="compact" surface={false} icon={<Users size={20} />} title={t("officeHours.noAttendees")} description={t("officeHours.noAttendeesHint")} />
      ) : (
        <ol className="overflow-hidden rounded-xl border border-border">
          {bookings.map((booking, index) => (
            <li key={booking.id} className="flex items-center gap-3 border-t border-border px-3 py-2 first:border-t-0">
              <span className="w-6 shrink-0 font-mono text-xs text-txt-3">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{studentLabel(booking)}</span>
              <span className="shrink-0 text-xs text-txt-3">{new Date(booking.bookedAt).toLocaleString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </li>
          ))}
        </ol>
      )}
    </DetailPane>
  );
}
