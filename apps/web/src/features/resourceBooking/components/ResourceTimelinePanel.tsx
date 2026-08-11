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

  const selectedName = selected?.kind === "room" ? selected.room.name : selected?.resource.name;
  const selectedMeta = selected?.kind === "room"
    ? [t(`roomType.${selected.room.roomType}`), selected.room.capacity ? t("booking.capacity", { capacity: selected.room.capacity }) : null].filter(Boolean).join(" · ")
    : selected?.resource.equipmentType || t("type.equipment");

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(30rem,1fr)_minmax(0,1.18fr)]">
        <ResourcePicker
          rooms={rooms}
          resources={resources}
          isLoading={loadingRooms || loadingResources}
          selected={selected}
          onSelect={(target) => setSelected(target)}
        />

        <div className="space-y-3 lg:sticky lg:top-6">
          {selected ? (
            <Surface variant="muted" padding="sm" className="relative overflow-hidden">
              <Icon.CheckCircle aria-hidden="true" className="pointer-events-none absolute -bottom-5 -right-3 size-20 text-primary-300 opacity-[0.06]" />
              <div className="relative flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-good/10 text-good"><Icon.Check size={17} /></span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-txt-4">{t("picker.selectedLabel")}</p>
                  <p className="truncate text-sm font-semibold text-txt-1">{selectedName}</p>
                  <p className="truncate text-xs text-txt-3">{selectedMeta}</p>
                </div>
              </div>
            </Surface>
          ) : null}

          {!selected ? (
            <Surface padding="none" className="overflow-hidden">
              <EmptyState glyph="schedule" icon={<Icon.CalendarMonth size={22} />} title={t("timeline.selectResourceTitle")} description={t("timeline.selectResource")} />
            </Surface>
          ) : (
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
        </div>
      </div>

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
