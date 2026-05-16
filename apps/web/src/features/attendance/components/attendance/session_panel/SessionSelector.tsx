// Dropdowns to select a session: first by type, then by session number.
import { useState, useMemo, useEffect } from "react";
import { Session } from "../../../../../shared/models/Session";

interface SessionSelectorProps {
  sessions: Session[];
  selectedSessionId: number | "";
  onSelect: (sessionId: number | "") => void;
}

// Helper to get unique session types
function getUniqueTypes(sessions: Session[]): string[] {
  const types = new Set(sessions.map(s => s.sessionType).filter(Boolean));
  return Array.from(types);
}

export function SessionSelector({ sessions, selectedSessionId, onSelect }: SessionSelectorProps) {
  const sessionTypes = useMemo(() => getUniqueTypes(sessions), [sessions]);

  // Determine default type: prefer "Računarske vežbe", else first type, else empty string
  const defaultType = useMemo(() => {
    if (sessionTypes.includes("Računarske vežbe")) return "Računarske vežbe";
    return sessionTypes[0] || "";
  }, [sessionTypes]);

  const [selectedType, setSelectedType] = useState<string>(defaultType);

  // Update selectedType when defaultType changes (e.g., sessions loaded asynchronously)
  useEffect(() => {
    if (defaultType && !selectedType) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedType(defaultType);
    }
  }, [defaultType, selectedType]);

  const filteredSessions = useMemo(() => {
    if (!selectedType) return [];
    return sessions.filter(s => s.sessionType === selectedType);
  }, [sessions, selectedType]);

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    // Clear selected session if it doesn't belong to the new type
    if (selectedSessionId !== "") {
      const stillValid = filteredSessions.some(s => s.id === selectedSessionId);
      if (!stillValid) onSelect("");
    }
  };

  const handleSessionChange = (sessionId: number | "") => {
    onSelect(sessionId);
  };

  if (sessions.length === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
      {/* Session type filter */}
      <div className="flex-1 min-w-0">
        <label className="block text-sm font-medium text-gray-700 mb-1">Tip termina</label>
        <select
          value={selectedType}
          onChange={(e) => handleTypeChange(e.target.value)}
          className="input-field w-full"
        >
          {sessionTypes.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>

      {/* Session number selector */}
      <div className="flex-1 min-w-0">
        <label className="block text-sm font-medium text-gray-700 mb-1">Termin</label>
        <select
          value={selectedSessionId}
          onChange={(e) => handleSessionChange(e.target.value ? Number(e.target.value) : "")}
          className="input-field w-full"
          disabled={filteredSessions.length === 0}
        >
          <option value="">— Izaberite termin —</option>
          {filteredSessions.map(s => (
            <option key={s.id} value={s.id}>
              Termin #{s.sessionNumber}
            </option>
          ))}
        </select>
        {filteredSessions.length === 0 && (
          <p className="text-xs text-amber-600 mt-1">Nema termina za ovaj tip.</p>
        )}
      </div>
    </div>
  );
}