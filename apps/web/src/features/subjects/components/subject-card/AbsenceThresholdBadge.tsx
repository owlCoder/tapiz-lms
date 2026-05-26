import { useTranslation } from "react-i18next";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";

export function AbsenceThresholdBadge({ threshold }: { threshold: number }) {
  const { t } = useTranslation("subjects");

  return (
    <Tooltip text={t("card.absenceTooltip")}>
      <span className="hidden xs:inline whitespace-nowrap border border-border px-1.5 py-px font-mono text-[9px] text-txt-3">
        ={threshold} izost.
      </span>
    </Tooltip>
  );
}
