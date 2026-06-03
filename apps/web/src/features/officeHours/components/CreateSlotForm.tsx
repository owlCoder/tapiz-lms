import { useState } from "react";
import { useCreateSlot } from "../hooks/useOfficeHours";

interface CreateSlotFormProps {
  onDone: () => void;
}

const inputCls = "w-full border border-border bg-ink-400 px-2.5 py-1.5 text-[13px] text-txt-1 outline-none focus:border-primary-300";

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

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">Početak</label>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">Kraj</label>
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputCls} required />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-txt-2">Lokacija</label>
        <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kancelarija 204" className={inputCls} maxLength={200} />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-txt-2">Maks. prijava</label>
        <input
          type="number"
          value={maxBookings}
          onChange={(e) => setMaxBookings(Number(e.target.value))}
          min={1}
          max={100}
          className="w-20 border border-border bg-ink-400 px-2.5 py-1.5 text-[13px] text-txt-1 outline-none focus:border-primary-300"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-txt-2">Napomene</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputCls} maxLength={1000} />
      </div>
      {error && <p className="text-xs text-warn">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="bg-primary-300 px-3 py-1.5 text-sm font-medium text-ink-000 disabled:opacity-50"
        >
          {isPending ? "Čuvanje..." : "Sačuvaj termin"}
        </button>
        <button type="button" onClick={onDone} className="px-3 py-1.5 text-sm text-txt-3">
          Otkaži
        </button>
      </div>
    </form>
  );
}
