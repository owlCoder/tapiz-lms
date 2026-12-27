import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@tapizlabs/ui";
import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import { dateLocale, formatTime } from "../../../utils/date";

interface SlotRowProps {
  slot: SlotDto;
  /** Code of the slot's subject, when the list mixes subjects. */
  subject?: string;
  booked?: boolean;
  focused?: boolean;
  /** What can be done with the slot. */
  children?: ReactNode;
}

/** One office hours slot: the day on the left, time, place and how full it is. */
export function SlotRow({ slot, subject, booked, focused, children }: SlotRowProps) {
  const { t } = useTranslation("subjects");
  const start = new Date(slot.startsAt);
  const full = slot.bookingCount >= slot.maxBookings;
  const weekday = start.toLocaleDateString(dateLocale(), { weekday: "long" });

  return (
    <li
      id={focused ? `notification-office-hours-${slot.id}` : undefined}
      className={`flex flex-wrap items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3 ${focused ? "bg-ink-300" : ""}`}
    >
      <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-[10px] bg-ink-300 leading-none">
        <span className="font-mono text-lg font-bold text-txt-1">{start.getDate()}</span>
        <span className="mt-0.5 text-2xs font-semibold text-txt-3">{start.toLocaleDateString(dateLocale(), { month: "short" })}</span>
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-sm font-semibold text-txt-1">
          <span className="font-mono">{formatTime(slot.startsAt)} - {formatTime(slot.endsAt)}</span>
          <span className="ml-2 font-normal text-txt-3">{weekday}</span>
        </p>
        <p className="text-xs wrap-break-word text-txt-3">{[subject, slot.location].filter(Boolean).join(" · ")}</p>
        {slot.notes && <p className="text-xs wrap-break-word text-txt-3">{slot.notes}</p>}
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-txt-3">
          {booked ? (
            <StatusBadge variant="success" label={t("officeHours.booked")} />
          ) : full ? (
            <StatusBadge variant="warning" label={t("officeHours.full")} />
          ) : null}
          <span>{t("officeHours.capacity", { booked: slot.bookingCount, total: slot.maxBookings })}</span>
        </p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-1 max-sm:basis-full max-sm:justify-end">{children}</div>}
    </li>
  );
}
