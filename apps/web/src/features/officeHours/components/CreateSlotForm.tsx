import { useState } from "react";
import { useCreateSlot } from "../hooks/useOfficeHours";

interface CreateSlotFormProps {
  onDone: () => void;
}

export function CreateSlotForm({ onDone }: CreateSlotFormProps) {
  const [startsAt,    setStartsAt]    = useState("");
  const [endsAt,      setEndsAt]      = useState("");
  const [location,    setLocation]    = useState("");
  const [maxBookings, setMaxBookings] = useState(1);
  const [notes,       setNotes]       = useState("");
  const [error,       setError]       = useState<string | null>(null);

  const { mutate, isPending } = useCreateSlot();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!startsAt || !endsAt) { setError("Datum i vreme su obavezni"); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { setError("Kraj mora biti posle početka"); return; }
    mutate(
      { startsAt, endsAt, location, maxBookings, notes },
      { onSuccess: onDone, onError: () => setError("Greška pri kreiranju termina") },
    );
  };

  const labelClass = "block text-xs font-medium mb-1";
  const inputStyle: React.CSSProperties = {
    background: "var(--color-surface-3)",
    border:     "1px solid var(--color-border-lo)",
    color:      "var(--color-txt-1)",
    borderRadius: "6px",
    padding:    "6px 10px",
    width:      "100%",
    fontSize:   "13px",
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} style={{ color: "var(--color-txt-2)" }}>Početak</label>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} style={inputStyle} required />
        </div>
        <div>
          <label className={labelClass} style={{ color: "var(--color-txt-2)" }}>Kraj</label>
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} style={inputStyle} required />
        </div>
      </div>
      <div>
        <label className={labelClass} style={{ color: "var(--color-txt-2)" }}>Lokacija</label>
        <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kancelarija 204" style={inputStyle} maxLength={200} />
      </div>
      <div>
        <label className={labelClass} style={{ color: "var(--color-txt-2)" }}>Maks. prijava</label>
        <input type="number" value={maxBookings} onChange={(e) => setMaxBookings(Number(e.target.value))} min={1} max={100} style={{ ...inputStyle, width: "80px" }} />
      </div>
      <div>
        <label className={labelClass} style={{ color: "var(--color-txt-2)" }}>Napomene</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={inputStyle} maxLength={1000} />
      </div>
      {error && <p className="text-xs" style={{ color: "var(--color-error)" }}>{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--color-primary-300)", color: "#000" }}
        >
          {isPending ? "Čuvanje..." : "Sačuvaj termin"}
        </button>
        <button type="button" onClick={onDone} className="rounded px-3 py-1.5 text-sm" style={{ color: "var(--color-txt-3)" }}>
          Otkaži
        </button>
      </div>
    </form>
  );
}
