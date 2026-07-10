import { useTranslation } from "react-i18next";
import { Tooltip } from "@tapizlabs/ui";

export function AbsenceThresholdBadge({ threshold }: { threshold: number }) {
  const { t } = useTranslation("subjects");

  return (
    <Tooltip text={t("card.absenceTooltip")}>
      <span className="hidden xs:inline whitespace-nowrap border border-border px-1.5 py-px text-[10px] text-txt-3">
        ={threshold} izost.
      </span>
    </Tooltip>
  );
}

