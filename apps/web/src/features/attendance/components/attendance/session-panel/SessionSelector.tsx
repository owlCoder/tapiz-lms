import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { Session } from "../../../../../shared/models/Session";
import type { SessionType } from "../../../../../constants/SessionTypes";
import { Select, FieldLabel } from "@tapizlabs/ui";
import { sessionOptionDetails } from "../../../sessionOptionLabel";
import type { SessionGroup } from "../../sessions/types";

interface SessionSelectorProps {
  /** Terms of the subject: each groups the realizations held by different assistants or days. */
  groups: SessionGroup<Session>[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

function getUniqueTypes(groups: SessionGroup<Session>[]): string[] {
  return [...new Set(groups.map((g) => g.sessionType).filter(Boolean))];
}

/** "Danijel Jovanović · 21.10.26." for one realization, the assistants' names for several. */
function termDetails(group: SessionGroup<Session>): string {
  if (group.sessions.length === 1) return sessionOptionDetails(group.sessions[0]);
  const names = group.sessions.map((s) => s.assistant && `${s.assistant.firstName} ${s.assistant.lastName}`.trim()).filter(Boolean);
  return [...new Set(names)].join(", ");
}

export function SessionSelector({ groups, selectedKey, onSelect }: SessionSelectorProps) {
  const { t } = useTranslation("attendance");
  const sessionTypes = useMemo(() => getUniqueTypes(groups), [groups]);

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

  const filteredGroups = useMemo(
    () => groups.filter((g) => g.sessionType === selectedType).sort((a, b) => a.sessionNumber - b.sessionNumber),
    [groups, selectedType],
  );

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    if (selectedKey && !groups.some((g) => g.sessionType === type && g.key === selectedKey)) onSelect("");
  };

  if (groups.length === 0) return null;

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
          value={selectedKey}
          onChange={(e) => onSelect(e.target.value)}
          disabled={filteredGroups.length === 0}
        >
          <option value="">{t("panel.selectSession", { defaultValue: "- Izaberite termin -" })}</option>
          {filteredGroups.map((g) => (
            <option key={g.key} value={g.key}>
              {t("filters.sessionNumber", { number: g.sessionNumber })} · {termDetails(g)}
            </option>
          ))}
        </Select>
        {filteredGroups.length === 0 && (
          <p className="text-xs text-warn mt-1">{t("sessions.page.emptyType", { type: selectedType })}</p>
        )}
      </div>
    </div>
  );
}
