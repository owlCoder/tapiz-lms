import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, EmptyState, OfficeHours, Plus, Select, StatusBadge, Trash } from "@tapizlabs/ui";
import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { dateLocale, formatTime } from "../../../utils/date";
import { useToast } from "../../../shared/hooks/useToast";
import { useMySubjects } from "../../subjects";
import { useAssistantSlots, useDeleteSlot } from "../hooks/useOfficeHours";
import { SlotDetail } from "./SlotDetail";
import { SlotFormDialog } from "./SlotFormDialog";

type Period = "upcoming" | "past";

export function AssistantOfficeHoursPanel() {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { data: subjects = [] } = useMySubjects();
  const [editing, setEditing] = useState<SlotDto | "new" | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [period, setPeriod] = useState<Period>("upcoming");

  const upcoming = useAssistantSlots(true);
  const past = useAssistantSlots(false);
  const { mutate: deleteSlot, isPending: deleting } = useDeleteSlot();

  const now = new Date();
  const slots = period === "upcoming" ? upcoming.data ?? [] : (past.data ?? []).filter((slot) => new Date(slot.startsAt) < now);
  const isLoading = period === "upcoming" ? upcoming.isLoading : past.isLoading;
  // On a wide screen the first slot is open from the start.
  const shown = slots.find((slot) => slot.id === selectedId) ?? slots[0] ?? null;
  const subjectName = (id: number | null) => subjects.find((subject) => subject.id === id)?.name;
  const add = <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing("new")}>{t("officeHours.newSlot")}</Button>;

  const confirmDelete = () => {
    if (deleteId === null) return;
    deleteSlot(deleteId, {
      onSuccess: () => showToast(t("officeHours.deleteSuccess"), true),
      onError: () => showToast(t("officeHours.deleteError"), false),
      onSettled: () => { setDeleteId(null); setSelectedId(null); },
    });
  };

  return (
    <div className="w-full space-y-4">
      <ScreenTitle
        title={t("officeHoursPage.title")}
        subtitle={upcoming.data ? t("officeHoursPage.upcomingCount", { count: upcoming.data.length }) : undefined}
      >
        {add}
      </ScreenTitle>

      {isLoading ? (
        <PageLoadingState />
      ) : period === "upcoming" && !shown && past.data?.length === 0 ? (
        <EmptyState size="large" icon={<OfficeHours />} title={t("officeHours.empty.upcomingTitle")} description={t("officeHours.empty.upcomingBody")} action={add} />
      ) : (
        <ListDetail
          chosen={selectedId !== null}
          list={(
            <SelectList
              header={(
                <Select aria-label={t("officeHours.period")} value={period} onChange={(event) => { setPeriod(event.target.value as Period); setSelectedId(null); }}>
                  <option value="upcoming">{t("officeHours.tab.upcoming")}</option>
                  <option value="past">{t("officeHours.tab.past")}</option>
                </Select>
              )}
              empty={t(period === "upcoming" ? "officeHours.empty.upcomingTitle" : "officeHours.empty.pastTitle")}
              items={slots.map((slot) => ({
                id: slot.id,
                title: `${new Date(slot.startsAt).toLocaleDateString(dateLocale(), { day: "numeric", month: "short" })}, ${formatTime(slot.startsAt)} - ${formatTime(slot.endsAt)}`,
                meta: [subjectName(slot.subjectId), slot.location].filter(Boolean).join(" · "),
                badge: slot.bookingCount >= slot.maxBookings ? <StatusBadge variant="warning" label={t("officeHours.full")} /> : undefined,
              }))}
              selectedId={shown?.id ?? null}
              onSelect={setSelectedId}
            />
          )}
          detail={shown && (
            <SlotDetail
              key={shown.id}
              slot={shown}
              subject={subjectName(shown.subjectId)}
              onBack={() => setSelectedId(null)}
              onEdit={period === "upcoming" ? () => setEditing(shown) : undefined}
              onDelete={() => setDeleteId(shown.id)}
            />
          )}
        />
      )}

      {editing !== null && (
        <SlotFormDialog
          slot={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onDone={() => {
            showToast(t(editing === "new" ? "officeHours.createSuccess" : "officeHours.updateSuccess"), true);
            setEditing(null);
          }}
        />
      )}

      {deleteId !== null && (
        <ConfirmDialog
          title={t("officeHours.deleteTitle")}
          description={t("officeHours.deleteDesc")}
          confirmLabel={t("officeHours.delete")}
          danger
          icon={<Trash size={16} />}
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
