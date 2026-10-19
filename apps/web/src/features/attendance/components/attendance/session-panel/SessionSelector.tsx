import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Session } from "../../../../../shared/models/Session";
import type { SessionType } from "../../../../../constants/SessionTypes";
import { Select, FieldLabel } from "@tapizlabs/ui";
import { sessionOptionDetails } from "../../../sessionOptionLabel";

interface SessionSelectorProps {
  sessions: Session[];
  selectedSessionId: number | "";
  onSelect: (sessionId: number | "") => void;
}

function getUniqueTypes(sessions: Session[]): string[] {
  const types = new Set(sessions.map(s => s.sessionType).filter(Boolean));
  return Array.from(types);
}

export function SessionSelector({ sessions, selectedSessionId, onSelect }: SessionSelectorProps) {
  const { t } = useTranslation("attendance");
  const sessionTypes = useMemo(() => getUniqueTypes(sessions), [sessions]);

  const defaultType = useMemo(() => {
    if (sessionTypes.includes("Računarske vežbe")) return "Računarske vežbe";
    return sessionTypes[0] || "";
  }, [sessionTypes]);

  const [selectedType, setSelectedType] = useState<string>(defaultType);

  useEffect(() => {
    if (defaultType && !sessionTypes.includes(selectedType)) {
      setSelectedType(defaultType); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [defaultType, selectedType, sessionTypes]);

  const filteredSessions = useMemo(() => {
    if (!selectedType) return [];
    return sessions.filter(s => s.sessionType === selectedType).sort((a, b) => a.sessionNumber - b.sessionNumber || a.id - b.id);
  }, [sessions, selectedType]);

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    if (selectedSessionId !== "") {
      const stillValid = sessions.some(s => s.sessionType === type && s.id === selectedSessionId);
      if (!stillValid) onSelect("");
    }
  };

  if (sessions.length === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="flex-1 min-w-0">
        <FieldLabel htmlFor="session-type-select">{t("qr.page.typeLabel")}</FieldLabel>
        <Select
          id="session-type-select"
          value={selectedType}
          onChange={(e) => handleTypeChange(e.target.value)}
        >
          {sessionTypes.map(type => (
            <option key={type} value={type}>
              {t(`sessionTypes.${type as SessionType}`, { defaultValue: type })}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex-1 min-w-0">
        <FieldLabel htmlFor="session-number-select">{t("qr.page.numberLabel")}</FieldLabel>
        <Select
          id="session-number-select"
          value={selectedSessionId}
          onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : "")}
          disabled={filteredSessions.length === 0}
        >
          <option value="">{t("panel.selectSession", { defaultValue: "- Izaberite termin -" })}</option>
          {filteredSessions.map(s => (
            <option key={s.id} value={s.id}>
              {t("filters.sessionNumber", { number: s.sessionNumber })} · {sessionOptionDetails(s)}
            </option>
          ))}
        </Select>
        {filteredSessions.length === 0 && (
          <p className="text-xs text-warn mt-1">{t("sessions.page.emptyType", { type: selectedType })}</p>
        )}
      </div>
    </div>
  );
}
