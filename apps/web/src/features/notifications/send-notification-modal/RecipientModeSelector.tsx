import { useNamespace } from "../../../i18n/useNamespace";
import { ChoiceRow } from "./ChoiceRow";
import type { RecipientMode } from "./types";

interface RecipientModeSelectorProps {
  mode: RecipientMode;
  enrolled: number;
  onChange: (mode: RecipientMode) => void;
}

export function RecipientModeSelector({ mode, enrolled, onChange }: RecipientModeSelectorProps) {
  const { t } = useNamespace("notifications");

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-txt-2">{t("modal.recipientLabel")}</p>
      <ul className="overflow-hidden rounded-xl border border-(--tapiz-card-border)">
        <ChoiceRow
          title={t("modal.allStudents")}
          detail={`${enrolled} ${t("modal.studentLabel", { count: enrolled })}`}
          checked={mode === "all"}
          onSelect={() => onChange("all")}
        />
        <ChoiceRow title={t("modal.individual")} detail={t("modal.individualHint")} checked={mode === "single"} onSelect={() => onChange("single")} />
      </ul>
    </div>
  );
}
