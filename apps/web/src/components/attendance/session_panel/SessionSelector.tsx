import { Session } from "../../../models/sessions/Session";

interface SessionSelectorProps {
  sessions: Session[];
  selectedSessionId: number | "";
  onSelect: (sessionId: number | "") => void;
}

export function SessionSelector({ sessions, selectedSessionId, onSelect }: SessionSelectorProps) {
  if (sessions.length === 0) return null;
  return (
    <div>
      <label className="label">Termin</label>
      <select
        value={selectedSessionId}
        onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : "")}
        className="input-field"
      >
        <option value="">— Izaberi termin —</option>
        {sessions.map((s) => (
          <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
        ))}
      </select>
    </div>
  );
}