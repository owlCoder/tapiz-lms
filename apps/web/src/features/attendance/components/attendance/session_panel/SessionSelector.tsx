import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Session } from "../../../../../shared/models/Session";
import type { SessionType } from "../../../../../constants/SessionTypes";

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
    if (defaultType && !selectedType) {
      setSelectedType(defaultType); // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [defaultType, selectedType]);

  const filteredSessions = useMemo(() => {
    if (!selectedType) return [];
    return sessions.filter(s => s.sessionType === selectedType);
  }, [sessions, selectedType]);

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    if (selectedSessionId !== "") {
      const stillValid = filteredSessions.some(s => s.id === selectedSessionId);
      if (!stillValid) onSelect("");
    }
  };

  if (sessions.length === 0) return null;

  const labelCls = "block text-xs font-medium text-txt-3 mb-1";
  const selectCls = "w-full border border-border-hi bg-ink-400 px-2.5 py-1.5 text-sm text-txt-1 outline-none focus:border-primary-300";

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
      <div className="flex-1 min-w-0">
        <label className={labelCls}>{t("qr.page.typeLabel")}</label>
        <select
          value={selectedType}
          onChange={(e) => handleTypeChange(e.target.value)}
          className={selectCls}
        >
          {sessionTypes.map(type => (
            <option key={type} value={type}>
              {t(`sessionTypes.${type as SessionType}`, { defaultValue: type })}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 min-w-0">
        <label className={labelCls}>{t("qr.page.numberLabel")}</label>
        <select
          value={selectedSessionId}
          onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : "")}
          className={selectCls}
          disabled={filteredSessions.length === 0}
        >
          <option value="">{t("panel.selectSession", { defaultValue: "— Izaberite termin —" })}</option>
          {filteredSessions.map(s => (
            <option key={s.id} value={s.id}>
              {t("filters.sessionNumber", { number: s.sessionNumber })}
            </option>
          ))}
        </select>
        {filteredSessions.length === 0 && (
          <p className="text-xs text-warn mt-1">{t("sessions.page.emptyType", { type: selectedType })}</p>
        )}
      </div>
    </div>
  );
}
