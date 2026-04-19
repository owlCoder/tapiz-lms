// Dropdown to select which session to view or manage.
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
      <p className="mb-1">Termin</p>
      <select
        value={selectedSessionId}
        onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : "")}
        className="input-field"
      >
        <option value="">— Izaberite termin —</option>
        {sessions.map((s) => (
          <option key={s.id} value={s.id}>
            Termin #{s.sessionNumber}{s.sessionType ? ` — ${s.sessionType}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
