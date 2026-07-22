import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import { useSlotBookings } from "../hooks/useOfficeHours";
import { ActionMenu, Button, SidePanel, Skeleton } from "@tapizlabs/ui";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { LIST_ROW_CLASSNAME } from "../../../shared/components/ui/listRowStyles";
import * as Icon from "@tapizlabs/ui";
import { dateLocale } from "../../../utils/date";

const PAGE_SIZE = 5;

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
  const { t } = useTranslation("subjects");
  const [showBookingsModal, setShowBookingsModal] = useState(false);
  const [page, setPage] = useState(1);
  const { data: bookings = [], isLoading: loadingBookings } = useSlotBookings(
    role === "assistant" && showBookingsModal ? slot.id : 0,
  );
  const confirmedBookings = bookings.filter((booking) => booking.status === "confirmed");
  const totalPages = Math.max(1, Math.ceil(confirmedBookings.length / PAGE_SIZE));
  const pagedBookings = confirmedBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const isFull = slot.bookingCount >= slot.maxBookings;
  const fillPct = slot.maxBookings > 0 ? Math.round((slot.bookingCount / slot.maxBookings) * 100) : 0;
  const locale = dateLocale();

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  const endTime = new Date(slot.endsAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const formatStudentLabel = (booking: typeof confirmedBookings[number]) => {
    if (booking.smer && booking.indexNumber && booking.enrollmentYear) {
      return `${booking.smer} ${booking.indexNumber}/${booking.enrollmentYear}`;
    }
    if (booking.smer && booking.indexNumber) {
      return `${booking.smer} ${booking.indexNumber}`;
    }
    return `#${booking.studentId}`;
  };

  const progressColor = isFull
    ? "bg-warn"
    : fillPct >= 75
      ? "bg-signal-400"
      : "bg-good";

  return (
    <>
      <div className={`${LIST_ROW_CLASSNAME} min-h-48`}>
        <Icon.OfficeHours aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8">
          <span className="text-xs font-semibold text-primary-300">
            K{String(index).padStart(2, "0")}
          </span>
        </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <p className="text-base font-semibold text-txt-1 group-hover:text-primary-300">
                  {formatTime(slot.startsAt)} - {endTime}
                </p>

                {(slot.location || slot.notes) && (
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-txt-4">
                    {slot.location && (
                    <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                        <Icon.OfficeHours size={11} className="shrink-0 text-primary-300" />
                        <span>{slot.location}</span>
                      </span>
                    )}
                    {slot.notes && (
                      <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                        <Icon.Info size={11} className="shrink-0 text-primary-300" />
                        <span>{slot.notes}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2 self-start">
                {role === "assistant" && (
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${
                    isFull
                      ? "border-warn/50 bg-warn/10 text-warn"
                      : "border-primary-300/16 bg-primary-300/8 text-primary-300"
                  }`}>
                    <Icon.Users size={11} className="shrink-0" />
                    {slot.bookingCount}/{slot.maxBookings}
                  </span>
                )}

                <div className="flex shrink-0 items-center">
                  {role === "assistant" && (
                    <ActionMenu
                      label={t("officeHours.actions")}
                      icon={<Icon.Edit size={12} />}
                      buttonClassName="inline-flex items-center"
                      items={[
                        {
                          key: "attendees",
                          label: t("officeHours.viewAttendees"),
                          icon: <Icon.Users size={14} />,
                          onSelect: () => { setPage(1); setShowBookingsModal(true); },
                        },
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
                    <Button type="button" size="xs" icon={<Icon.Check size={13} />} onClick={onBook}>
                      {t("officeHours.book")}
                    </Button>
                  )}
                  {role === "student" && isBooked && onCancel && (
                    <Button type="button" variant="ghost" size="xs" icon={<Icon.Trash size={13} />} onClick={onCancel}>
                      {t("officeHours.cancelBooking")}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs text-txt-4">
                <span className={isFull ? "text-warn" : ""}>
                  {t("officeHours.capacity", { booked: slot.bookingCount, total: slot.maxBookings })}
                  {isFull ? ` · ${t("officeHours.full")}` : ""}
                </span>
                <span className="shrink-0">{fillPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-500">
                <div
                  className={`h-full rounded-full transition-all ${progressColor}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </div>
        </div>
      </div>
      </div>

      {role === "assistant" && (
        <SidePanel
          isOpen={showBookingsModal}
          onClose={() => setShowBookingsModal(false)}
          title={t("officeHours.attendeesTitle")}
          subtitle={t("officeHours.attendeesSubtitle", { count: confirmedBookings.length })}
          icon={<Icon.Users size={18} className="text-primary-300" />}
          width="md"
          closeLabel={t("officeHours.form.cancel")}
          footer={
            <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => setShowBookingsModal(false)}>
              {t("officeHours.form.cancel")}
            </Button>
          }
        >
          <div className="space-y-3">
            {loadingBookings ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-lg border border-border-hi bg-ink-300 px-3 py-2.5 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                ))}
              </div>
            ) : confirmedBookings.length === 0 ? (
              <p className="text-sm text-txt-4">{t("officeHours.noAttendees")}</p>
            ) : (
              <>
                <div className="space-y-2">
                  {pagedBookings.map((booking, bookingIndex) => (
                    <div key={booking.id} className="rounded-lg border border-border bg-ink-200 px-3 py-2.5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-hi bg-ink-400">
                          <span className="text-xs font-semibold text-primary-300">
                            {String((page - 1) * PAGE_SIZE + bookingIndex + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-txt-1">
                            {formatStudentLabel(booking)}
                          </p>
                          <p className="mt-0.5 text-xs text-txt-4">
                            {new Date(booking.bookedAt).toLocaleString(locale, {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    totalItems={confirmedBookings.length}
                    pageSize={PAGE_SIZE}
                    onChange={setPage}
                  />
                )}
              </>
            )}
          </div>
        </SidePanel>
      )}
    </>
  );
}
