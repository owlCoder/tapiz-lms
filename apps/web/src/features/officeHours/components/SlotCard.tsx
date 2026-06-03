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
    new Date(iso).toLocaleString("sr-RS", {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  return (
    <div className="border border-border bg-ink-300 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="font-medium text-txt-1">
            {formatTime(slot.startsAt)} — {new Date(slot.endsAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
          </div>
          {slot.location && (
            <div className="text-txt-3">📍 {slot.location}</div>
          )}
          {slot.notes && (
            <div className="text-txt-3">{slot.notes}</div>
          )}
          <div className={isFull ? "text-warn" : "text-txt-3"}>
            {slot.bookingCount}/{slot.maxBookings} {isFull ? "— popunjeno" : "mesta"}
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          {role === "assistant" && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="bg-ink-400 px-2 py-1 text-xs text-txt-3 transition-colors hover:text-warn"
            >
              Obriši
            </button>
          )}
          {role === "student" && !isBooked && !isFull && onBook && (
            <button
              type="button"
              onClick={onBook}
              className="bg-primary-300 px-2 py-1 text-xs font-medium text-ink-000 transition-colors"
            >
              Prijavi se
            </button>
          )}
          {role === "student" && isBooked && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="bg-ink-400 px-2 py-1 text-xs text-txt-3 transition-colors"
            >
              Otkaži
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
