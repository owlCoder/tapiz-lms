import type { SlotDto } from "../services/officeHoursService";

interface SlotCardProps {
  slot:      SlotDto;
  role:      "assistant" | "student";
  isBooked?: boolean;
  onBook?:   () => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

export function SlotCard({ slot, role, isBooked, onBook, onCancel, onDelete }: SlotCardProps) {
  const isFull = slot.bookingCount >= slot.maxBookings;

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString("sr", {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  return (
    <div
      className="rounded-lg p-4 text-sm"
      style={{
        background:   "var(--color-surface-2)",
        border:       "1px solid var(--color-border-lo)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-medium" style={{ color: "var(--color-txt-1)" }}>
            {formatTime(slot.startsAt)} — {new Date(slot.endsAt).toLocaleTimeString("sr", { hour: "2-digit", minute: "2-digit" })}
          </div>
          {slot.location && (
            <div style={{ color: "var(--color-txt-3)" }}>📍 {slot.location}</div>
          )}
          {slot.notes && (
            <div style={{ color: "var(--color-txt-3)" }}>{slot.notes}</div>
          )}
          <div style={{ color: isFull ? "var(--color-error)" : "var(--color-txt-3)" }}>
            {slot.bookingCount}/{slot.maxBookings} {isFull ? "— popunjeno" : "mesta"}
          </div>
        </div>

        <div className="flex flex-shrink-0 gap-2">
          {role === "assistant" && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="rounded px-2 py-1 text-xs transition-colors"
              style={{ background: "var(--color-surface-3)", color: "var(--color-txt-3)" }}
            >
              Obriši
            </button>
          )}
          {role === "student" && !isBooked && !isFull && onBook && (
            <button
              type="button"
              onClick={onBook}
              className="rounded px-2 py-1 text-xs font-medium transition-colors"
              style={{ background: "var(--color-primary-300)", color: "#000" }}
            >
              Prijavi se
            </button>
          )}
          {role === "student" && isBooked && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded px-2 py-1 text-xs transition-colors"
              style={{ background: "var(--color-surface-3)", color: "var(--color-txt-3)" }}
            >
              Otkaži
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
