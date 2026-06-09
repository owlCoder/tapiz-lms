import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAssistantSlots, useDeleteSlot } from "../hooks/useOfficeHours";
import type { SlotDto } from "@tapizlabs/sdk/resources/officeHours/officeHoursService";
import { useToast } from "../../../shared/hooks/useToast";
import { SlotCard } from "./SlotCard";
import { CreateSlotForm } from "./CreateSlotForm";
import { EditSlotForm } from "./EditSlotForm";
import { Button, ConfirmDialog, EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

type Tab = "upcoming" | "past";

export function AssistantOfficeHoursPanel() {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();

  const [showForm, setShowForm]         = useState(false);
  const [editSlot, setEditSlot]         = useState<SlotDto | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SlotDto | null>(null);
  const [tab, setTab]                   = useState<Tab>("upcoming");

  const { data: upcoming = [], isLoading: loadingUpcoming } = useAssistantSlots(true);
  const { data: past = [],     isLoading: loadingPast     } = useAssistantSlots(false);
  const { mutate: deleteSlot, isPending: deleting } = useDeleteSlot();

  const slots    = tab === "upcoming" ? upcoming : past.filter((s) => new Date(s.startsAt) < new Date());
  const isLoading = tab === "upcoming" ? loadingUpcoming : loadingPast;

  const handleEdit = (slot: SlotDto) => {
    setShowForm(false);
    setEditSlot(slot);
  };

  const handleNewSlot = () => {
    setEditSlot(null);
    setShowForm((v) => !v);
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
      {showForm && (
        <div className="animate-fade-in-up">
          <CreateSlotForm
            onDone={(ok) => {
              setShowForm(false);
              if (ok) showToast(t("officeHours.createSuccess"), true);
            }}
          />
        </div>
      )}

      {editSlot && (
        <div className="animate-fade-in-up">
          <EditSlotForm
            slot={editSlot}
            onDone={(ok) => {
              setEditSlot(null);
              if (ok) showToast(t("officeHours.updateSuccess"), true);
            }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-fit gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
          {(["upcoming", "past"] as Tab[]).map((t2) => (
            <button
              key={t2}
              onClick={() => setTab(t2)}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                tab === t2
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              {t2 === "upcoming" ? <Icon.Calendar size={14} /> : <Icon.Clock size={14} />}
              {t(`officeHours.tab.${t2}`)}
            </button>
          ))}
        </div>
        <Button
          variant="primary"
          icon={<Icon.Plus size={15} />}
          onClick={handleNewSlot}
        >
          {t("officeHours.newSlot")}
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-4 space-y-3">
              <div className="flex items-start gap-3">
                <Skeleton className="h-9 w-9 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-16 shrink-0" />
              </div>
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && slots.length === 0 && !showForm && !editSlot && (
        <EmptyState icon={<Icon.OfficeHours size={22} />} message={t(`officeHours.empty.${tab}`)} />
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
