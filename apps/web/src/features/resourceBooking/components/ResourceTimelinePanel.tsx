import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { ResourceBookingDto } from "@tapizlabs/sdk/resource-booking";
import {
  useBookableResources,
  useBookableRooms,
  useCancelResourceBooking,
  useResourceBookingsForDate,
  useRoomBookingsForDate,
} from "../hooks/useResourceBooking";
import { facultyManagerService, type StudyProgram } from "@tapizlabs/sdk/faculty-manager";
import type { FMAssistantRow, FMDeptOption } from "../../facultyManager";
import { useToast } from "../../../shared/hooks/useToast";
import { ResourcePicker, type BookingTarget } from "./ResourcePicker";
import { ResourceDayTimeline, type OrgContextResolver } from "./ResourceDayTimeline";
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

  const { data: rooms = [], isLoading: loadingRooms } = useBookableRooms();
  const { data: resources = [], isLoading: loadingResources } = useBookableResources();
  const [selected, setSelected] = useState<BookingTarget | null>(null);
  const [date, setDate] = useState(() => new Date());

  const dateKey = toDateKey(date);
  const roomId = selected?.kind === "room" ? selected.room.id : 0;
  const resourceId = selected?.kind === "resource" ? selected.resource.id : 0;
  const { data: roomBookings = [], isLoading: loadingRoomBookings } = useRoomBookingsForDate(roomId, dateKey);
  const { data: resourceBookings = [], isLoading: loadingResourceBookings } = useResourceBookingsForDate(resourceId, dateKey);
  const bookings = selected?.kind === "room" ? roomBookings : resourceBookings;
  const loadingBookings = selected?.kind === "room" ? loadingRoomBookings : loadingResourceBookings;

  // Department/study-program name resolution is FM-only: facultyManagerService is not
  // reachable from the assistant role, and no booking-creation form sets these ids yet
  // (they're seed-data-only today), so assistant mode simply falls back to "#id".
  // Read-only here (this panel never mutates departments/study programs) — cache for a
  // few minutes so switching tabs/pages doesn't re-fetch these near-static lists every time.
  const { data: departments = [] } = useQuery<FMDeptOption[]>({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data),
    enabled: mode === "fm",
    staleTime: 5 * 60 * 1000,
  });
  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["fm", "study-programs"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
    enabled: mode === "fm",
    staleTime: 5 * 60 * 1000,
  });
  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
    enabled: mode === "fm",
    staleTime: 5 * 60 * 1000,
  });
  const resolveOrgContext: OrgContextResolver | undefined = mode === "fm" ? {
    departmentName: (id) => departments.find((d) => d.id === id)?.name ?? null,
    chairName: () => null,
    studyProgramName: (id) => studyPrograms.find((s) => s.id === id)?.name ?? null,
  } : undefined;
  const resolveBookedByName = mode === "fm"
    ? (userId: number) => {
        const a = assistants.find((row) => row.id === userId);
        return a ? `${a.firstName} ${a.lastName}` : null;
      }
    : undefined;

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
        rooms={rooms}
        resources={resources}
        isLoading={loadingRooms || loadingResources}
        selected={selected}
        onSelect={(target) => setSelected(target)}
      />

      {!selected && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="schedule" icon={<Icon.CalendarMonth size={22} />} message={t("timeline.selectResource")} />
        </Surface>
      )}

      {selected && (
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
          resolveOrgContext={resolveOrgContext}
          resolveBookedByName={resolveBookedByName}
        />
      )}

      <BookingSlotForm
        mode={mode}
        target={selected}
        bookableResources={resources}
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
