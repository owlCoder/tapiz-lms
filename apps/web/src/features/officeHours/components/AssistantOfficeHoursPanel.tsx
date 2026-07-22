import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAssistantSlots, useDeleteSlot } from "../hooks/useOfficeHours";
import type { SlotDto } from "@tapizlabs/sdk/office-hours";
import { useToast } from "../../../shared/hooks/useToast";
import { SlotCard } from "./SlotCard";
import { CreateSlotForm } from "./CreateSlotForm";
import { EditSlotForm } from "./EditSlotForm";
import { ConfirmDialog, EmptyState, SegmentedTabs, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

type Tab = "upcoming" | "past";

interface AssistantOfficeHoursPanelProps {
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function AssistantOfficeHoursPanel({ createOpen, onCreateOpenChange }: AssistantOfficeHoursPanelProps = {}) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();

  const [internalShowForm, setInternalShowForm] = useState(false);
  const [editSlot, setEditSlot]         = useState<SlotDto | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SlotDto | null>(null);
  const [tab, setTab]                   = useState<Tab>("upcoming");

  const { data: upcoming = [], isLoading: loadingUpcoming } = useAssistantSlots(true);
  const { data: past = [],     isLoading: loadingPast     } = useAssistantSlots(false);
  const { mutate: deleteSlot, isPending: deleting } = useDeleteSlot();
  const showForm = createOpen ?? internalShowForm;
  const setShowForm = onCreateOpenChange ?? setInternalShowForm;

  const slots    = tab === "upcoming" ? upcoming : past.filter((s) => new Date(s.startsAt) < new Date());
  const isLoading = tab === "upcoming" ? loadingUpcoming : loadingPast;

  const handleEdit = (slot: SlotDto) => {
    setShowForm(false);
    setEditSlot(slot);
  };

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;
    deleteSlot(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("officeHours.deleteSuccess"), true);
        setConfirmDelete(null);
      },
      onError: () => {
        showToast(t("officeHours.deleteError"), false);
        setConfirmDelete(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <CreateSlotForm
        isOpen={showForm}
        onDone={(ok) => {
          setShowForm(false);
          if (ok) showToast(t("officeHours.createSuccess"), true);
        }}
      />

      <EditSlotForm
        slot={editSlot}
        isOpen={editSlot !== null}
        onDone={(ok) => {
          setEditSlot(null);
          if (ok) showToast(t("officeHours.updateSuccess"), true);
        }}
      />

      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          activeId={tab}
          onChange={(id) => setTab(id as Tab)}
          items={[
            { id: "upcoming", label: t("officeHours.tab.upcoming"), icon: <Icon.Calendar size={14} /> },
            { id: "past", label: t("officeHours.tab.past"), icon: <Icon.Clock size={14} /> },
          ]}
        />
        <div className="flex items-center gap-4 text-sm text-txt-3">
          <span><strong className="text-primary-300">{upcoming.length}</strong> {t("officeHours.tab.upcoming")}</span>
          <span><strong className="text-txt-1">{past.length}</strong> {t("officeHours.tab.past")}</span>
        </div>
      </Surface>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Surface key={i} padding="md" className="space-y-3">
              <div className="flex items-start gap-3">
                <Skeleton className="h-9 w-9 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-16 shrink-0" />
              </div>
              <Skeleton className="h-1.5 w-full" />
            </Surface>
          ))}
        </div>
      )}

      {!isLoading && slots.length === 0 && !showForm && !editSlot && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.OfficeHours size={22} />} message={t(`officeHours.empty.${tab}`)} />
        </Surface>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {slots.map((slot, index) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            index={index + 1}
            role="assistant"
            onEdit={() => handleEdit(slot)}
            onDelete={() => setConfirmDelete(slot)}
          />
        ))}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("officeHours.deleteTitle")}
          description={t("officeHours.deleteDesc")}
          confirmLabel={t("officeHours.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
