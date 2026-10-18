import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { ResourceBookingDto } from "@tapizlabs/sdk/resource-booking";
import { Button, EmptyState, StatusBadge, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { dateLocale } from "../../../utils/date";

/** Timeline spans the full calendar day so no booking (however early/late) is ever hidden. */
const DAY_START_HOUR = 0;
const DAY_END_HOUR = 24;

interface EmptySlot {
  startTime: Date;
  endTime: Date;
}

interface ResourceDayTimelineProps {
  date: Date;
  bookings: ResourceBookingDto[];
  isLoading: boolean;
  onPrevDay: () => void;
  onNextDay: () => void;
  onToday: () => void;
  onSelectEmptySlot: (slot: EmptySlot) => void;
  /** FM can also cancel a confirmed booking directly from the timeline. */
  onCancelBooking?: (booking: ResourceBookingDto) => void;
  canRequestOrBook: boolean;
  resolveOrgContext?: OrgContextResolver;
  /** Resolves `bookedByUserId` to a display name (falls back to `#id` when unresolved). */
  resolveBookedByName?: (userId: number) => string | null;
}

function formatTime(d: Date, locale: string, endBoundary = false): string {
  if (endBoundary && d.getHours() === 0 && d.getMinutes() === 0) return "24:00";
  return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

function suggestedSlot(start: Date, end: Date): EmptySlot | null {
  const now = new Date();
  const nextStart = new Date(start);
  if (nextStart <= now) {
    nextStart.setTime(now.getTime());
    const roundedMinutes = Math.ceil(nextStart.getMinutes() / 30) * 30;
    nextStart.setMinutes(roundedMinutes, 0, 0);
  }
  if (nextStart >= end) return null;
  return { startTime: nextStart, endTime: new Date(Math.min(end.getTime(), nextStart.getTime() + 60 * 60 * 1000)) };
}

/** Resolves department/chair/study-program ids to display names; falls back to `#id` when unresolved. */
export interface OrgContextResolver {
  departmentName: (id: number) => string | null;
  chairName: (id: number) => string | null;
  studyProgramName: (id: number) => string | null;
}

function orgContextLabel(booking: ResourceBookingDto, resolve?: OrgContextResolver): string | null {
  const parts: string[] = [];
  if (booking.departmentId) parts.push(resolve?.departmentName(booking.departmentId) ?? `#${booking.departmentId}`);
  if (booking.chairId) parts.push(resolve?.chairName(booking.chairId) ?? `#${booking.chairId}`);
  if (booking.studyProgramId) parts.push(resolve?.studyProgramName(booking.studyProgramId) ?? `#${booking.studyProgramId}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function ResourceDayTimeline({
  date,
  bookings,
  isLoading,
  onPrevDay,
  onNextDay,
  onToday,
  onSelectEmptySlot,
  onCancelBooking,
  canRequestOrBook,
  resolveOrgContext,
  resolveBookedByName,
}: ResourceDayTimelineProps) {
  const { t } = useTranslation("resourceBooking");
  const locale = dateLocale();

  const dayStart = new Date(date);
  dayStart.setHours(DAY_START_HOUR, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(DAY_END_HOUR, 0, 0, 0);

  const sorted = [...bookings].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Build the list of segments (booking or empty gap) spanning [dayStart, dayEnd).
  type Segment = { kind: "booking"; booking: ResourceBookingDto } | { kind: "empty"; start: Date; end: Date };
  const segments: Segment[] = [];
  let cursor = dayStart;
  for (const booking of sorted) {
    const start = new Date(booking.startTime);
    const end = new Date(booking.endTime);
    if (start > dayEnd || end < dayStart) continue;
    const clampedStart = start < dayStart ? dayStart : start;
    const clampedEnd = end > dayEnd ? dayEnd : end;
    if (clampedStart > cursor) segments.push({ kind: "empty", start: cursor, end: clampedStart });
    segments.push({ kind: "booking", booking });
    if (clampedEnd > cursor) cursor = clampedEnd;
  }
  if (cursor < dayEnd) segments.push({ kind: "empty", start: cursor, end: dayEnd });

  const isToday = new Date().toDateString() === date.toDateString();
  const dateLabel = date.toLocaleDateString(locale, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

  return (
    <Surface padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="xs" icon={<Icon.ChevronLeft size={14} />} onClick={onPrevDay} aria-label={t("timeline.prevDay")} />
          <div className="min-w-40 text-center text-sm font-semibold text-txt-1">{dateLabel}</div>
          <Button type="button" variant="ghost" size="xs" icon={<Icon.ChevronRight size={14} />} onClick={onNextDay} aria-label={t("timeline.nextDay")} />
        </div>
        {!isToday && (
          <Button type="button" variant="outline-secondary" size="xs" icon={<Icon.CalendarMonth size={13} />} onClick={onToday}>
            {t("timeline.today")}
          </Button>
        )}
      </div>

      {isLoading && (
        <PageLoadingState />
      )}

      {!isLoading && segments.length === 0 && (
        <EmptyState glyph="schedule" icon={<Icon.CalendarMonth size={22} />} title={t("timeline.empty")} description={t("timeline.emptyDesc")} />
      )}

      {!isLoading && segments.length > 0 && (
        <ul className="space-y-2">
          {segments.map((seg, idx) => {
            if (seg.kind === "empty") {
              const durationMin = (seg.end.getTime() - seg.start.getTime()) / 60000;
              if (durationMin < 15) return null;
              const suggested = suggestedSlot(seg.start, seg.end);
              return (
                <li key={`empty-${idx}`}>
                  {canRequestOrBook && suggested ? (
                    <button
                      type="button"
                      onClick={() => onSelectEmptySlot(suggested)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-border/60 bg-transparent px-4 py-3 text-left transition-colors hover:border-border-hi hover:bg-(--tapiz-selected-soft)"
                    >
                      <span className="text-sm text-txt-4">
                        {formatTime(seg.start, locale)} – {formatTime(seg.end, locale, true)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-300">
                        <Icon.Plus size={12} />
                        {t("timeline.requestSlot")}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-dashed border-border/40 px-4 py-3 text-sm text-txt-4">
                      {formatTime(seg.start, locale)} – {formatTime(seg.end, locale, true)} · {suggested ? t("timeline.free") : t("timeline.past")}
                    </div>
                  )}
                </li>
              );
            }

            const { booking } = seg;
            const isPending = booking.status === "pending";
            const who = booking.guestName
              ?? (booking.bookedByUserId != null
                ? (resolveBookedByName?.(booking.bookedByUserId) ?? `#${booking.bookedByUserId}`)
                : t("timeline.unknownRequester"));
            const context = orgContextLabel(booking, resolveOrgContext);
            // Defense bookings carry structured fields instead of free-text purpose.
            const detail = booking.bookingType === "defense"
              ? [booking.candidateName, booking.thesisTitle].filter(Boolean).join(", ")
              : booking.purpose;

            return (
              <li key={booking.id}>
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    isPending
                      ? "border-dashed border-warning/40 bg-warning/5"
                      : "border-border/60 bg-ink-300/35"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-txt-1">
                        {formatTime(new Date(booking.startTime), locale)} – {formatTime(new Date(booking.endTime), locale, true)}
                      </span>
                      <StatusBadge
                        label={isPending ? t("timeline.statusPending") : t("timeline.statusConfirmed")}
                        variant={isPending ? "pending" : "success"}
                      />
                      {booking.guestName && <StatusBadge label={t("timeline.guestBadge")} variant="info" />}
                      {booking.bookingType === "defense" && <StatusBadge label={t("bookingType.defense")} variant="info" />}
                    </div>
                    <p className="truncate text-xs text-txt-3">
                      {who}
                      {context ? ` · ${context}` : ""}
                      {detail ? ` · ${detail}` : ""}
                    </p>
                    {booking.bookingType === "defense" && booking.mentorName && (
                      <p className="truncate text-xs text-txt-4">{t("defense.mentorLabel")}: {booking.mentorName}</p>
                    )}
                  </div>
                  {onCancelBooking && booking.status === "confirmed" && (
                    <Button type="button" variant="ghost" size="xs" icon={<Icon.Trash size={13} />} onClick={() => onCancelBooking(booking)}>
                      {t("booking.cancelBooking")}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Surface>
  );
}
