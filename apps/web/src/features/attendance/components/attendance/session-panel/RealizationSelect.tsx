import { useTranslation } from "react-i18next";
import { FieldLabel, Select } from "@tapizlabs/ui";
import type { Session } from "../../../../../shared/models/Session";
import { sessionOptionDetails } from "../../../sessionOptionLabel";

interface RealizationSelectProps {
  sessions: Session[];
  value: number;
  onChange: (sessionId: number) => void;
}

/** Which realization of the term (assistant and day) manual entries are recorded into. */
export function RealizationSelect({ sessions, value, onChange }: RealizationSelectProps) {
  const { t } = useTranslation("attendance");
  return (
    <div className="min-w-0 sm:max-w-sm">
      <FieldLabel htmlFor="session-realization-select">{t("panel.targetLabel")}</FieldLabel>
      <Select id="session-realization-select" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {sessions.map((s) => (
          <option key={s.id} value={s.id}>{sessionOptionDetails(s)}</option>
        ))}
      </Select>
    </div>
  );
}
