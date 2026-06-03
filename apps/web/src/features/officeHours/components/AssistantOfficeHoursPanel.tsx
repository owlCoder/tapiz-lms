import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAssistantSlots, useDeleteSlot } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";
import { CreateSlotForm } from "./CreateSlotForm";
import { Button } from "../../../shared/components/ui/forms/Button";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import * as Icon from "../../../shared/components/icons";

export function AssistantOfficeHoursPanel() {
  const { t } = useTranslation("subjects");
  const [showForm, setShowForm] = useState(false);
  const { data: slots = [], isLoading } = useAssistantSlots(true);
  const { mutate: deleteSlot } = useDeleteSlot();

  return (
    <div className="space-y-5">
      <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-200">
        <div className="flex flex-col gap-4 border-b border-border px-4.5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-txt-1">{t("officeHours.title")}</h3>
            <p className="mt-1 text-xs text-txt-4">{t("officeHours.count", { count: slots.length })}</p>
          </div>
          <Button
            size="sm"
            variant={showForm ? "ghost" : "primary"}
            icon={showForm ? <Icon.X size={14} /> : <Icon.Plus size={14} />}
            onClick={() => setShowForm((current) => !current)}
          >
            {showForm ? t("officeHours.form.cancel") : t("officeHours.newSlot")}
          </Button>
        </div>

        {showForm && (
          <div className="animate-fade-in-up px-4.5 py-4">
            <CreateSlotForm onDone={() => setShowForm(false)} />
          </div>
        )}
      </div>

      {isLoading && <div className="text-sm text-txt-3">{t("officeHours.loading")}</div>}

      {!isLoading && slots.length === 0 && !showForm && (
        <EmptyState icon={<Icon.OfficeHours size={22} />} message={t("officeHours.emptyAssistant")} />
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {slots.map((slot) => (
          <SlotCard
            key={slot.id}
            slot={slot}
            role="assistant"
            onDelete={() => deleteSlot(slot.id)}
          />
        ))}
      </div>
    </div>
  );
}
