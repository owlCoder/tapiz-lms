import { useTranslation } from "react-i18next";
import type { SlotDto } from "../services/officeHoursService";
import { Button } from "../../../shared/components/ui/forms/Button";

interface SlotCardProps {
  slot:      SlotDto;
  role:      "assistant" | "student";
  isBooked?: boolean;
  onBook?:   () => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

export function SlotCard({ slot, role, isBooked, onBook, onCancel, onDelete }: SlotCardProps) {
  const { t, i18n } = useTranslation("subjects");
  const isFull = slot.bookingCount >= slot.maxBookings;
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-medium text-txt-1">
            {formatTime(slot.startsAt)} — {new Date(slot.endsAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
          </div>
          {slot.location && (
            <div className="text-txt-3">{slot.location}</div>
          )}
          {slot.notes && (
            <div className="text-txt-3">{slot.notes}</div>
          )}
          <div className={isFull ? "text-warn" : "text-txt-3"}>
            {t("officeHours.capacity", { booked: slot.bookingCount, total: slot.maxBookings })} {isFull ? `- ${t("officeHours.full")}` : ""}
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          {role === "assistant" && onDelete && (
            <Button type="button" variant="ghost" size="xs" onClick={onDelete}>
              {t("officeHours.delete")}
            </Button>
          )}
          {role === "student" && !isBooked && !isFull && onBook && (
            <Button type="button" size="xs" onClick={onBook}>
              {t("officeHours.book")}
            </Button>
          )}
          {role === "student" && isBooked && onCancel && (
            <Button type="button" variant="ghost" size="xs" onClick={onCancel}>
              {t("officeHours.cancelBooking")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
