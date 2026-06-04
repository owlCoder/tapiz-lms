import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SlotDto } from "../services/officeHoursService";
import { useSlotBookings } from "../hooks/useOfficeHours";
import { ActionMenu, Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface SlotCardProps {
  slot:      SlotDto;
  index:     number;
  role:      "assistant" | "student";
  isBooked?: boolean;
  onEdit?:   () => void;
  onBook?:   () => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

export function SlotCard({ slot, index, role, isBooked, onEdit, onBook, onCancel, onDelete }: SlotCardProps) {
  const { t, i18n } = useTranslation("subjects");
  const [showBookings, setShowBookings] = useState(false);
  const { data: bookings = [], isLoading: loadingBookings } = useSlotBookings(
    role === "assistant" && showBookings ? slot.id : 0,
  );

  const isFull = slot.bookingCount >= slot.maxBookings;
  const fillPct = slot.maxBookings > 0 ? Math.round((slot.bookingCount / slot.maxBookings) * 100) : 0;
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  const endTime = new Date(slot.endsAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  const progressColor = isFull
    ? "bg-warn"
    : fillPct >= 75
      ? "bg-yellow-400"
      : "bg-good";

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <span className="font-mono text-xs font-semibold text-primary-300">
            K{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-semibold text-txt-1">
            {formatTime(slot.startsAt)} — {endTime}
          </p>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-txt-4">
              <span className={isFull ? "text-warn" : ""}>
                {t("officeHours.capacity", { booked: slot.bookingCount, total: slot.maxBookings })}
                {isFull ? ` · ${t("officeHours.full")}` : ""}
              </span>
              <span>{fillPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-500">
              <div
                className={`h-full rounded-full transition-all ${progressColor}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          {(slot.location || slot.notes) && (
            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-txt-4">
              {slot.location && <span>{slot.location}</span>}
              {slot.notes && <span>{slot.notes}</span>}
            </div>
          )}

          {role === "assistant" && (
            <button
              onClick={() => setShowBookings((v) => !v)}
              className="flex items-center gap-1 text-xs text-primary-300 hover:text-primary-200 transition-colors"
            >
              <Icon.Users size={12} />
              {t("officeHours.viewAttendees")}
              {showBookings ? <Icon.ChevronUp size={11} /> : <Icon.ChevronDown size={11} />}
            </button>
          )}

          {showBookings && (
            <div className="mt-1 space-y-1 border-t border-border pt-2">
              {loadingBookings && (
                <p className="text-xs text-txt-4">{t("officeHours.loading")}</p>
              )}
              {!loadingBookings && bookings.length === 0 && (
                <p className="text-xs text-txt-4">{t("officeHours.noAttendees")}</p>
              )}
              {bookings.filter((b) => b.status === "confirmed").map((b) => (
                <div key={b.id} className="flex items-center gap-2 text-xs text-txt-2">
                  <Icon.User size={11} className="text-txt-4" />
                  <span>#{b.studentId}</span>
                  {b.note && <span className="text-txt-4">· {b.note}</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 gap-2 sm:self-start">
          {role === "assistant" && (onEdit || onDelete) && (
            <ActionMenu
              label={t("officeHours.actions")}
              icon={<Icon.Edit size={12} />}
              items={[
                ...(onEdit ? [{
                  key: "edit",
                  label: t("officeHours.edit"),
                  icon: <Icon.Edit size={14} />,
                  onSelect: onEdit,
                }] : []),
                ...(onDelete ? [{
                  key: "delete",
                  label: t("officeHours.delete"),
                  icon: <Icon.Trash size={14} />,
                  danger: true,
                  onSelect: onDelete,
                }] : []),
              ]}
            />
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
