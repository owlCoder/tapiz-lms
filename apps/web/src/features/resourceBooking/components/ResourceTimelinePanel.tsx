import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceBookingDto, ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { useBookableResources, useCancelResourceBooking, useResourceBookingsForDate } from "../hooks/useResourceBooking";
import { useToast } from "../../../shared/hooks/useToast";
import { ResourcePicker } from "./ResourcePicker";
import { ResourceDayTimeline } from "./ResourceDayTimeline";
import { BookingSlotForm } from "./BookingSlotForm";
import { ConfirmDialog, EmptyState, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface ResourceTimelinePanelProps {
  /** "fm" can direct-book (with guest toggle) and cancel any booking; "assistant" can only request. */
  mode: "fm" | "assistant";
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ResourceTimelinePanel({ mode }: ResourceTimelinePanelProps) {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();

  const { data: resources = [], isLoading: loadingResources } = useBookableResources();
  const [selectedResource, setSelectedResource] = useState<ResourceDto | null>(null);
  const [date, setDate] = useState(() => new Date());

  const dateKey = toDateKey(date);
  const { data: bookings = [], isLoading: loadingBookings } = useResourceBookingsForDate(selectedResource?.id ?? 0, dateKey);

  const [slotForm, setSlotForm] = useState<{ startTime: Date; endTime: Date } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ResourceBookingDto | null>(null);
  const { mutate: cancelBooking, isPending: cancelling } = useCancelResourceBooking();

  const shiftDay = (delta: number) => setDate((d) => { const next = new Date(d); next.setDate(next.getDate() + delta); return next; });

  const handleCancelConfirm = () => {
    if (!cancelTarget) return;
    cancelBooking(cancelTarget.id, {
      onSuccess: () => { showToast(t("booking.cancelSuccess"), true); setCancelTarget(null); },
      onError: () => { showToast(t("booking.cancelError"), false); setCancelTarget(null); },
    });
  };

  return (
    <div className="space-y-5">
      <ResourcePicker
        resources={resources}
        isLoading={loadingResources}
        selectedId={selectedResource?.id ?? null}
        onSelect={(r) => setSelectedResource(r)}
      />

      {!selectedResource && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.CalendarMonth size={22} />} message={t("timeline.selectResource")} />
        </Surface>
      )}

      {selectedResource && (
        <ResourceDayTimeline
          date={date}
          bookings={bookings}
          isLoading={loadingBookings}
          onPrevDay={() => shiftDay(-1)}
          onNextDay={() => shiftDay(1)}
          onToday={() => setDate(new Date())}
          onSelectEmptySlot={(slot) => setSlotForm(slot)}
          onCancelBooking={mode === "fm" ? (booking) => setCancelTarget(booking) : undefined}
          canRequestOrBook
        />
      )}

      <BookingSlotForm
        mode={mode}
        resource={selectedResource}
        initialSlot={slotForm}
        isOpen={slotForm != null}
        onDone={(ok) => {
          setSlotForm(null);
          if (ok) showToast(mode === "fm" ? t("booking.createSuccess") : t("request.createSuccess"), true);
        }}
      />

      {cancelTarget && (
        <ConfirmDialog
          title={t("booking.cancelTitle")}
          description={t("booking.cancelDescription")}
          confirmLabel={t("booking.cancelConfirm")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={cancelling}
          onConfirm={handleCancelConfirm}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}
