import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Info, Check } from "@tapizlabs/ui";

interface Props { meetsRequirement: boolean; remainingAbsences: number; }

export const ThresholdBadge = React.memo(function ThresholdBadge({ meetsRequirement, remainingAbsences }: Props) {
  const { t } = useNamespace("dashboard");
  return meetsRequirement ? (
    <span className="inline-flex items-center gap-1 rounded-md border border-good/30 bg-good/10 px-2 py-0.5 text-[11px] font-medium text-good shrink-0">
      <Check size={10} />{t("student.kpi.requirementMet")}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-md border border-warn/30 bg-warn/10 px-2 py-0.5 text-[11px] font-medium text-warn shrink-0">
      <Info size={10} />{remainingAbsences > 0 ? t("student.kpi.remainingAbsences", { count: remainingAbsences }) : t("student.kpi.thresholdExceeded")}
    </span>
  );
});

