import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceBookingDto, ResourceDto, RoomDto } from "@tapizlabs/sdk/resource-booking";
import { useApproveBooking, useBookableResources, useBookableRooms, usePendingBookings, useRejectBooking } from "../hooks/useResourceBooking";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, ConfirmDialog, EmptyState, Skeleton, StatusBadge, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { dateLocale } from "../../../utils/date";

function formatRange(startTime: string, endTime: string, locale: string): string {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const dateFmt = start.toLocaleDateString(locale, { weekday: "short", day: "2-digit", month: "short" });
  const timeFmt = (d: Date) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  return `${dateFmt} · ${timeFmt(start)}–${timeFmt(end)}`;
}

export function PendingApprovalsPanel() {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();
  const locale = dateLocale();

  const { data: pending = [], isLoading } = usePendingBookings();
  const { data: resources = [] } = useBookableResources();
  const { data: rooms = [] } = useBookableRooms();
  const resourceById = new Map<number, ResourceDto>(resources.map((r) => [r.id, r]));
  const roomById = new Map<number, RoomDto>(rooms.map((r) => [r.id, r]));

  const targetName = (booking: ResourceBookingDto): string => {
    if (booking.roomId != null) return roomById.get(booking.roomId)?.name ?? `#${booking.roomId}`;
    return resourceById.get(booking.resourceId!)?.name ?? `#${booking.resourceId}`;
  };

  const { mutate: approve, isPending: approving } = useApproveBooking();
  const { mutate: reject, isPending: rejecting } = useRejectBooking();
  const [rejectTarget, setRejectTarget] = useState<ResourceBookingDto | null>(null);
  // One mutation serves every row, so its `isPending` alone would spin and disable all of them.
  // Tracking the in-flight id keeps the feedback on the row the manager actually clicked.
  const [approvingId, setApprovingId] = useState<number | null>(null);

  const handleApprove = (booking: ResourceBookingDto) => {
    setApprovingId(booking.id);
    approve(
      { bookingId: booking.id },
      {
        onSuccess: () => showToast(t("approval.approveSuccess"), true),
        onError: () => showToast(t("approval.approveError"), false),
        onSettled: () => setApprovingId(null),
      },
    );
  };

  const handleRejectConfirm = () => {
    if (!rejectTarget) return;
    reject(rejectTarget.id, {
      onSuccess: () => { showToast(t("approval.rejectSuccess"), true); setRejectTarget(null); },
      onError: () => { showToast(t("approval.rejectError"), false); setRejectTarget(null); },
    });
  };

  return (
    <div className="space-y-3">
      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-txt-2">
          <Icon.ClipboardCheck size={14} className="text-primary-300" />
          {t("approval.title")}
        </div>
        <span className="rounded-full bg-primary-300/8 px-2 py-0.5 text-xs font-semibold text-primary-300">{pending.length}</span>
      </Surface>

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {!isLoading && pending.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.ClipboardCheck size={22} />} message={t("approval.empty")} />
        </Surface>
      )}

      <div className="space-y-2">
        {pending.map((booking) => {
          return (
            <Surface key={booking.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-txt-1">{targetName(booking)}</span>
                  <StatusBadge label={t("timeline.statusPending")} variant="pending" />
                </div>
                <p className="text-xs text-txt-3">{formatRange(booking.startTime, booking.endTime, locale)}</p>
                {booking.bookingType === "defense" ? (
                  <p className="text-xs text-txt-4">
                    {booking.candidateName}, {booking.thesisTitle}
                    {booking.mentorName ? ` (${t("defense.mentorLabel")}: ${booking.mentorName})` : ""}
                  </p>
                ) : (
                  booking.purpose && <p className="text-xs text-txt-4">{booking.purpose}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="xs"
                  icon={<Icon.Check size={13} />}
                  loading={approving && approvingId === booking.id}
                  onClick={() => handleApprove(booking)}
                >
                  {t("approval.approve")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  icon={<Icon.X size={13} />}
                  onClick={() => setRejectTarget(booking)}
                >
                  {t("approval.reject")}
                </Button>
              </div>
            </Surface>
          );
        })}
      </div>

      {rejectTarget && (
        <ConfirmDialog
          title={t("approval.rejectTitle")}
          description={t("approval.rejectDescription")}
          confirmLabel={t("approval.reject")}
          danger
          icon={<Icon.X size={16} />}
          loading={rejecting}
          onConfirm={handleRejectConfirm}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}
