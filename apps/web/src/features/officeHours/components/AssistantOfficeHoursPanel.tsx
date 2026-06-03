import { useState } from "react";
import { useAssistantSlots, useDeleteSlot } from "../hooks/useOfficeHours";
import { SlotCard } from "./SlotCard";
import { CreateSlotForm } from "./CreateSlotForm";

export function AssistantOfficeHoursPanel() {
  const [showForm, setShowForm] = useState(false);
  const { data: slots = [], isLoading } = useAssistantSlots(true);
  const { mutate: deleteSlot } = useDeleteSlot();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
          Konsultacije
        </h3>
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="rounded px-3 py-1 text-xs font-medium"
            style={{ background: "var(--color-primary-300)", color: "#000" }}
          >
            + Dodaj termin
          </button>
        )}
      </div>

      {showForm && (
        <div
          className="rounded-lg p-4"
          style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border-lo)" }}
        >
          <CreateSlotForm onDone={() => setShowForm(false)} />
        </div>
      )}

      {isLoading && (
        <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Učitavanje...</div>
      )}

      {!isLoading && slots.length === 0 && !showForm && (
        <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema zakazanih termina</div>
      )}

      <div className="space-y-2">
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
